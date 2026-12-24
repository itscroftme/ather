import { NextResponse } from 'next/server';
import { getPublishedConfig } from '@/lib/cms/published-config';
import { getTebexServerClient } from '@/lib/tebex/client';
import { getBasketSession, clearBasketSession } from '@/lib/tebex/basket-session';
import { getTrustedClientIPv4 } from '@/lib/http/client-ip';
import { getGeyserTebexUsername, isEditionAllowed, normalizeMinecraftMode } from '@/lib/minecraft/identity';
import { parseAuthoritativeBasketCommerce } from '@/lib/tebex/basket-commerce';
import { addTebexGift, giftErrorMessage } from '@/lib/tebex/gift-request';
import { validateGiftUsername } from '@/lib/minecraft/gift-identity';
import { canVerifyRecipients, sameRecipientQuantities, verifyRecipientAdd } from '@/lib/tebex/recipient-quantity';
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
const fail = (error: string, status = 400) => json({ success: false, error }, status);
export async function POST(request: Request) {
    const published = await getPublishedConfig();
    if (!published.authenticationReady) return fail('Minecraft configuration is temporarily unavailable.',503);
    if (!published.store.gifting.enabled) return fail('Package gifting is disabled.',403);
    const session = getBasketSession(request);
    if (!session?.authenticated)
        return fail('Please select your player first.', 401);
    let stage = 'Request validation';
    try {
        const body = await request.json();
        const packageId = Number(body?.packageId);
        const edition = body?.edition;
        const username = typeof body?.username === 'string' ? body.username.trim() : '';
        const { settings } = published;
        const mode = normalizeMinecraftMode(settings.minecraftMode);
        if ((session.minecraftMode && session.minecraftMode !== mode) ||
            (published.source === 'database' && mode === 'geyser' && session.minecraftEdition === 'bedrock' && session.geyserPrefix !== settings.geyserPrefix)) {
            const response = fail('Server sign-in settings changed. Choose your player again.',409);
            clearBasketSession(response); return response;
        }
        if (!Number.isSafeInteger(packageId) || packageId < 1)
            return fail('Invalid package.');
        if ((edition !== 'java' && edition !== 'bedrock') || !isEditionAllowed(mode, edition))
            return fail('That Minecraft edition is unavailable.');
        const invalid = validateGiftUsername(username, edition);
        if (invalid)
            return fail(invalid);
        const target = mode === 'geyser' && edition === 'bedrock'
            ? getGeyserTebexUsername(username, settings.geyserPrefix)
            : username;
        if (target.length > 64 || /\p{C}/u.test(target))
            return fail('Invalid recipient username or Geyser prefix.');
        if (target.toLowerCase() === session.username.toLowerCase())
            return fail('To purchase for yourself, use Add to cart.');
        const ip = getTrustedClientIPv4(request);
        if (!ip)
            return fail('Your public IPv4 could not be determined. Check your local development IP setting or try again.', 503);
        const client = getTebexServerClient();
        stage = 'Buyer basket';
        const buyer = await client.getBasket(session.basketId);
        if (!buyer || buyer.complete || !parseAuthoritativeBasketCommerce(buyer).ok)
            return fail('Refresh your cart and try again.', 409);
        stage = 'Package eligibility';
        const packages = await client.getPackages(session.basketId, ip);
        const product = (packages as unknown as Array<{
            id: number;
            disable_gifting?: boolean;
            type?: string;
            is_recurring?: boolean;
        }>).find(p => Number(p.id) === packageId);
        if (!product || product.disable_gifting === true || product.type === 'subscription' || product.is_recurring === true)
            return fail('This package is unavailable for gifting.', 403);
        const site = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, '');
        stage = 'Recipient validation';
        const recipient = await client.createMinecraftBasket(target, `${site}/complete`, `${site}/store`, {}, true, ip);
        const rawId: unknown = recipient?.username_id;
        const recipientId = typeof rawId === 'string'
            ? rawId.trim()
            : typeof rawId === 'number' && Number.isSafeInteger(rawId)
                ? String(rawId)
                : '';
        const recipientUsername = typeof recipient?.username === 'string' ? recipient.username.trim() : '';
        if (!recipientId || recipientId === '0' || !recipientUsername)
            return fail('Tebex could not resolve that recipient.', 422);
        if (String(buyer.username_id) === recipientId)
            return fail('To purchase for yourself, use Add to cart.');
        stage = 'Buyer basket recheck';
        const current = await client.getBasket(session.basketId);
        if (!current || current.complete || !parseAuthoritativeBasketCommerce(current).ok || !canVerifyRecipients(current) || !sameRecipientQuantities(buyer, current))
            return fail('Your cart changed. Refresh it and try again.', 409);
        stage = 'Add gift';
        let mutationError: unknown = null;
        try {
            await addTebexGift(session.basketId, packageId, {
                targetId: recipientId,
            });
        }
        catch (error) {
            mutationError = error;
        }
        try {
            const updated = await client.getBasket(session.basketId);
            if (parseAuthoritativeBasketCommerce(updated).ok) {
                if (verifyRecipientAdd(current, updated, packageId, { id: recipientId, username: recipientUsername })) {
                    return json({ success: true, data: updated });
                }
                if (sameRecipientQuantities(current, updated)) {
                    return fail(mutationError ? giftErrorMessage(mutationError, stage) : 'Tebex did not add this gift. Check package purchase limits.', 409);
                }
            }
        }
        catch {
        }
        const response = json({ success: false, resetSession: true, error: 'Tebex could not verify this gift. Your basket session was reset for safety. Sign in again before purchasing.' }, 502);
        clearBasketSession(response);
        return response;
    }
    catch (e: any) {
        const message = giftErrorMessage(e, stage);
        console.warn('[Frost gifting]', stage, e?.status ?? 'local error', message);
        const status = Number(e?.status);
        return fail(message, status >= 400 && status <= 599 ? status : 502);
    }
}
