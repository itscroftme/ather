import { NextResponse } from 'next/server';
import { getPublishedConfig } from '@/lib/cms/published-config';
import type { SiteSettings } from '@/lib/cms/config-schema';
import { getTebexServerClient } from '@/lib/tebex/client';
import { getTrustedClientIPv4 } from '@/lib/http/client-ip';
import { getGeyserDisplayUsername, getGeyserTebexUsername, inferStorePlayerEdition, isEditionAllowed, normalizeMinecraftMode, normalizeRequestedEdition, type MinecraftEdition, type MinecraftMode, } from '@/lib/minecraft/identity';
import { clearBasketSession, getBasketSession, setBasketSession, } from '@/lib/tebex/basket-session';
const MAX_MINECRAFT_IDENTITY_LENGTH = 64;
function validateMinecraftIdentity(value: string): string | null {
    if (!value) {
        return 'Enter your username.';
    }
    if (value.length > MAX_MINECRAFT_IDENTITY_LENGTH) {
        return 'That username is too long.';
    }
    if (/\p{C}/u.test(value)) {
        return 'That username contains invalid characters.';
    }
    return null;
}
function validateGeyserPrefix(value: string): string | null {
    if (value.length > 16) {
        return 'The configured Geyser prefix is too long.';
    }
    if (/\p{C}/u.test(value)) {
        return 'The configured Geyser prefix contains invalid characters.';
    }
    return null;
}
function getSiteUrl(request: Request): string {
    const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    if (configured && configured !== 'https://your-domain.com') {
        return configured.replace(/\/$/, '');
    }
    return new URL(request.url).origin;
}
function editionUnavailableMessage(edition: MinecraftEdition, minecraftMode: MinecraftMode): string {
    if (minecraftMode === 'java') {
        return 'This store is configured for Minecraft Java Edition.';
    }
    if (minecraftMode === 'bedrock') {
        return 'This store is configured for Minecraft Bedrock Edition.';
    }
    return `${edition === 'java' ? 'Java' : 'Bedrock'} Edition login is unavailable.`;
}
function displayUsernameFor(tebexUsername: string, edition: MinecraftEdition, settings: SiteSettings): string {
    const minecraftMode = normalizeMinecraftMode(settings.minecraftMode);
    if (minecraftMode === 'geyser' && edition === 'bedrock') {
        return getGeyserDisplayUsername(tebexUsername, settings.geyserPrefix);
    }
    return tebexUsername;
}
export async function GET(request: Request) {
    const session = getBasketSession(request);
    if (!session || !session.authenticated) {
        return NextResponse.json({
            success: true,
            authenticated: false,
            player: null,
        });
    }
    const published = await getPublishedConfig();
    if (!published.authenticationReady) return NextResponse.json({success:false,error:'Minecraft configuration is temporarily unavailable.'},{status:503});
    const { settings } = published;
    const minecraftMode = normalizeMinecraftMode(settings.minecraftMode);
    if ((session.minecraftMode && session.minecraftMode !== minecraftMode) ||
        (published.source === 'database' && minecraftMode === 'geyser' && session.minecraftEdition === 'bedrock' && session.geyserPrefix !== settings.geyserPrefix)) {
        const response = NextResponse.json({
            success: true,
            authenticated: false,
            player: null,
        });
        clearBasketSession(response);
        return response;
    }
    try {
        const basket = await getTebexServerClient().getBasket(session.basketId);
        if (!basket || basket.complete === true) {
            const response = NextResponse.json({
                success: true,
                authenticated: false,
                player: null,
            });
            clearBasketSession(response);
            return response;
        }
        const tebexUsername = typeof basket.username === 'string' && basket.username.trim()
            ? basket.username.trim()
            : session.username;
        const usernameId = basket.username_id != null ? String(basket.username_id) : null;
        const edition = session.minecraftEdition ?? inferStorePlayerEdition(minecraftMode, tebexUsername, usernameId, settings.geyserPrefix);
        return NextResponse.json({
            success: true,
            authenticated: true,
            player: {
                username: displayUsernameFor(tebexUsername, edition, settings),
                usernameId,
                edition,
            },
            mode: minecraftMode,
        });
    }
    catch (error: any) {
        if (error?.status === 404 || error?.status === 422) {
            const response = NextResponse.json({
                success: true,
                authenticated: false,
                player: null,
            });
            clearBasketSession(response);
            return response;
        }
        return NextResponse.json({
            success: false,
            error: error?.message || 'Failed to read Tebex authentication state',
        }, { status: error?.status || 500 });
    }
}
export async function POST(request: Request) {
    try {
        const published = await getPublishedConfig();
        if (!published.authenticationReady) return NextResponse.json({success:false,error:'Minecraft configuration is temporarily unavailable.'},{status:503});
        const { settings } = published;
        const minecraftMode = normalizeMinecraftMode(settings.minecraftMode);
        const body = await request.json();
        const username = typeof body?.username === 'string' ? body.username.trim() : '';
        const requestedEdition = normalizeRequestedEdition(body?.platform, minecraftMode);
        if (!isEditionAllowed(minecraftMode, requestedEdition)) {
            return NextResponse.json({
                success: false,
                error: editionUnavailableMessage(requestedEdition, minecraftMode),
            }, { status: 400 });
        }
        const validationError = validateMinecraftIdentity(username);
        if (validationError) {
            return NextResponse.json({
                success: false,
                error: validationError,
            }, { status: 400 });
        }
        if (minecraftMode === 'geyser' && requestedEdition === 'bedrock') {
            const prefixError = validateGeyserPrefix(settings.geyserPrefix);
            if (prefixError) {
                return NextResponse.json({
                    success: false,
                    error: prefixError,
                }, { status: 500 });
            }
        }
        const siteUrl = getSiteUrl(request);
        const client = getTebexServerClient();
        const customerIp = getTrustedClientIPv4(request);
        if (!customerIp) {
            const hostname = new URL(request.url).hostname;
            const localDev = process.env.NODE_ENV === 'development' && ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
            return NextResponse.json({
                success: false,
                code: 'CUSTOMER_IP_UNAVAILABLE',
                error: localDev
                    ? 'Local testing needs your public IPv4 address. Set TEBEX_DEV_CUSTOMER_IPV4 and restart the development server.'
                    : 'We could not determine your network location. Please try again or contact the store administrator.',
            }, { status: 503 });
        }
        const tebexUsername = minecraftMode === 'geyser' && requestedEdition === 'bedrock'
            ? getGeyserTebexUsername(username, settings.geyserPrefix)
            : username;
        if (tebexUsername.length > MAX_MINECRAFT_IDENTITY_LENGTH) {
            return NextResponse.json({
                success: false,
                error: 'That username is too long after applying the configured Geyser prefix.',
            }, { status: 400 });
        }
        const basket = await client.createMinecraftBasket(tebexUsername, `${siteUrl}/complete`, `${siteUrl}/store`, {}, true, customerIp);
        if (!basket?.ident) {
            return NextResponse.json({ success: false, error: 'Tebex did not return a valid basket.' }, { status: 502 });
        }
        const resolvedTebexUsername = typeof basket.username === 'string' && basket.username.trim()
            ? basket.username.trim()
            : tebexUsername;
        const usernameId = basket.username_id != null ? String(basket.username_id) : null;
        const displayUsername = displayUsernameFor(resolvedTebexUsername, requestedEdition, settings);
        const response = NextResponse.json({
            success: true,
            authenticated: true,
            player: {
                username: displayUsername,
                usernameId,
                edition: requestedEdition,
            },
            platform: requestedEdition,
            mode: minecraftMode,
            basket,
        });
        setBasketSession(response, basket.ident, resolvedTebexUsername, {
            authenticated: true,
            authState: null,
            minecraftEdition: requestedEdition,
            minecraftMode: minecraftMode,
            geyserPrefix: minecraftMode === 'geyser' ? settings.geyserPrefix : null,
        });
        return response;
    }
    catch (error: any) {
        const tebexDetails = error?.body || null;
        const tebexMessage = typeof tebexDetails?.detail === 'string' && tebexDetails.detail.trim()
            ? tebexDetails.detail.trim()
            : typeof tebexDetails?.title === 'string' && tebexDetails.title.trim()
                ? tebexDetails.title.trim()
                : typeof tebexDetails?.message === 'string'
                    ? tebexDetails.message
                    : typeof tebexDetails?.error === 'string'
                        ? tebexDetails.error
                        : null;
        const ipRejected = /ip_address|ip address/i.test(tebexMessage || error?.message || '');
        if (ipRejected) {
            return NextResponse.json({
                success: false,
                code: 'CUSTOMER_IP_REJECTED',
                error: 'Tebex could not verify your network location. Please try again or contact the store administrator.',
            }, { status: 502 });
        }
        return NextResponse.json({
            success: false,
            error: tebexMessage || error?.message || 'Failed to create Minecraft basket',
        }, { status: error?.status || 500 });
    }
}
