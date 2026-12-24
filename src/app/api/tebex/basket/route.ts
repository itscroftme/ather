import { hasGiftMarker } from '@/lib/tebex/gift-fields';
import { canVerifyRecipients, sameRecipientQuantities, verifyRecipientAdd, verifyUniqueQuantity } from '@/lib/tebex/recipient-quantity';
import { giftErrorMessage } from '@/lib/tebex/gift-request';
import { NextResponse } from 'next/server';
import { getTebexServerClient } from '@/lib/tebex/client';
import { clearBasketSession, getBasketSession, } from '@/lib/tebex/basket-session';
import { parseAuthoritativeBasketCommerce } from '@/lib/tebex/basket-commerce';
const NO_STORE = {
    'Cache-Control': 'private, no-store, max-age=0',
};
function json(data: unknown, status = 200) {
    return NextResponse.json(data, {
        status,
        headers: NO_STORE,
    });
}
function unverifiedMutation() {
    const response = json({ success: false, resetSession: true, error: 'Tebex could not verify the updated quantities or recipients. Your basket session was reset for safety. Sign in again before purchasing.' }, 502);
    clearBasketSession(response);
    return response;
}
async function verifiedMutation(client: ReturnType<typeof getTebexServerClient>, basketId: string, before: any, mutate: () => Promise<unknown>, verify: (after: any) => boolean) {
    if (!canVerifyRecipients(before))
        return json({ success: false, error: 'Tebex returned incomplete recipient information. Review your cart in checkout.' }, 409);
    let failure: unknown = null;
    try {
        await mutate();
    }
    catch (e) {
        failure = e;
    }
    try {
        const after = await client.getBasket(basketId);
        if (parseAuthoritativeBasketCommerce(after).ok) {
            if (verify(after))
                return json({ success: true, data: after });
            if (sameRecipientQuantities(before, after)) {
                return json({ success: false, error: failure ? giftErrorMessage(failure, 'Basket update') : 'Tebex did not change the quantity. Check package purchase limits.', data: after }, 409);
            }
        }
    }
    catch { }
    return unverifiedMutation();
}
function parsePackageId(value: unknown): number | null {
    const packageId = Number(value);
    return Number.isSafeInteger(packageId) && packageId > 0 ? packageId : null;
}
function parseQuantity(value: unknown): number | null {
    const quantity = Number(value);
    return Number.isSafeInteger(quantity) && quantity >= 1 ? quantity : null;
}
function authoritativeQuantity(pkg: any): number | null {
    return parseQuantity(pkg?.in_basket?.quantity);
}
function validateBasketForClient(basket: any) {
    if (basket?.complete === true)
        return null;
    return parseAuthoritativeBasketCommerce(basket);
}
export async function GET(request: Request) {
    const session = getBasketSession(request);
    if (!session || !session.authenticated) {
        const response = json({ success: true, data: null });
        clearBasketSession(response);
        return response;
    }
    try {
        const basket = await getTebexServerClient().getBasket(session.basketId);
        const validation = validateBasketForClient(basket);
        if (validation && !validation.ok) {
            console.error('[P0-9] Tebex returned an invalid commercial basket:', validation.error);
            return json({
                success: false,
                error: 'Tebex returned incomplete basket pricing. Please refresh and try again.',
                details: validation.error,
            }, 502);
        }
        return json({ success: true, data: basket });
    }
    catch (error: any) {
        console.error('Error fetching basket:', error);
        if (error?.body)
            console.dir(error.body, { depth: null });
        if (error?.status === 404) {
            const response = json({ success: true, data: null });
            clearBasketSession(response);
            return response;
        }
        return json({
            success: false,
            error: error?.message || 'Failed to fetch basket',
            details: error?.body || null,
        }, error?.status || 500);
    }
}
export async function POST(request: Request) {
    const session = getBasketSession(request);
    if (!session || !session.authenticated) {
        return json({ success: false, error: 'Please authorize your Minecraft account with Tebex first' }, 401);
    }
    try {
        const body = await request.json();
        const packageId = parsePackageId(body?.packageId);
        if (packageId === null) {
            return json({ success: false, error: 'packageId must be a valid positive integer' }, 400);
        }
        const client = getTebexServerClient();
        const basket = await client.getBasket(session.basketId);
        if (!basket || basket.complete === true) {
            const response = json({ success: false, error: 'Basket is no longer active' }, 409);
            clearBasketSession(response);
            return response;
        }
        const beforeValidation = parseAuthoritativeBasketCommerce(basket);
        if (!beforeValidation.ok) {
            return json({
                success: false,
                error: 'Tebex returned incomplete basket pricing. Please refresh and try again.',
                details: beforeValidation.error,
            }, 502);
        }
        const matches = basket.packages?.filter((pkg: any) => Number(pkg?.id) === packageId) ?? [];
        const existingPackage = matches.length === 1 && !hasGiftMarker(matches[0]) ? matches[0] : null;
        if (existingPackage) {
            const current = authoritativeQuantity(existingPackage);
            if (current === null || !Number.isSafeInteger(current + 1))
                return json({ success: false, error: 'Invalid basket quantity.' }, 409);
            return await verifiedMutation(client, session.basketId, basket, () => client.updateQuantity(session.basketId, packageId, current + 1), after => verifyRecipientAdd(basket, after, packageId, null));
        }
        return await verifiedMutation(client, session.basketId, basket, () => client.addPackageToBasket(session.basketId, packageId, 1), after => verifyRecipientAdd(basket, after, packageId, null));
    }
    catch (error: any) {
        console.error('Error adding package to basket:', error);
        if (error?.body)
            console.dir(error.body, { depth: null });
        return json({
            success: false,
            error: error?.message || 'Failed to add item to basket',
            details: error?.body || null,
        }, error?.status || 500);
    }
}
export async function PUT(request: Request) {
    const session = getBasketSession(request);
    if (!session || !session.authenticated) {
        return json({ success: false, error: 'Please authorize your Minecraft account with Tebex first' }, 401);
    }
    try {
        const body = await request.json();
        const packageId = parsePackageId(body?.packageId);
        const quantity = parseQuantity(body?.quantity);
        if (packageId === null) {
            return json({ success: false, error: 'packageId must be a valid positive integer' }, 400);
        }
        if (quantity === null) {
            return json({ success: false, error: 'quantity must be a positive integer' }, 400);
        }
        const client = getTebexServerClient();
        const basket = await client.getBasket(session.basketId);
        if (!basket || basket.complete === true) {
            const response = json({ success: false, error: 'Basket is no longer active' }, 409);
            clearBasketSession(response);
            return response;
        }
        const beforeValidation = parseAuthoritativeBasketCommerce(basket);
        if (!beforeValidation.ok) {
            return json({
                success: false,
                error: 'Tebex returned incomplete basket pricing. Please refresh and try again.',
                details: beforeValidation.error,
            }, 502);
        }
        const matches = basket.packages?.filter((pkg: any) => Number(pkg?.id) === packageId) ?? [];
        if (matches.length > 1)
            return json({ success: false, error: "This package has multiple recipient rows. Edit it in Tebex checkout instead." }, 409);
        const existingPackage = matches[0];
        if (!existingPackage) {
            return json({
                success: false,
                error: 'Package not found in the current Tebex basket. Refresh the cart and try again.',
            }, 409);
        }
        if (authoritativeQuantity(existingPackage) === quantity)
            return json({ success: true, data: basket });
        return await verifiedMutation(client, session.basketId, basket, () => client.updateQuantity(session.basketId, packageId, quantity), after => verifyUniqueQuantity(basket, after, packageId, quantity));
    }
    catch (error: any) {
        console.error('Error updating basket quantity:', error);
        if (error?.body)
            console.dir(error.body, { depth: null });
        return json({
            success: false,
            error: error?.message || 'Failed to update basket',
            details: error?.body || null,
        }, error?.status || 500);
    }
}
export async function DELETE(request: Request) {
    const session = getBasketSession(request);
    if (!session || !session.authenticated) {
        return json({ success: false, error: 'Please authorize your Minecraft account with Tebex first' }, 401);
    }
    try {
        const body = await request.json();
        const packageId = parsePackageId(body?.packageId);
        if (packageId === null) {
            return json({ success: false, error: 'packageId must be a valid positive integer' }, 400);
        }
        const client = getTebexServerClient();
        const basket = await client.getBasket(session.basketId);
        if (!basket || basket.complete === true) {
            const response = json({ success: false, error: 'Basket is no longer active' }, 409);
            clearBasketSession(response);
            return response;
        }
        const matches = basket.packages?.filter((pkg: any) => Number(pkg?.id) === packageId) ?? [];
        if (matches.length > 1)
            return json({ success: false, error: "This package has multiple recipient rows. Edit it in Tebex checkout instead." }, 409);
        const existingPackage = matches[0];
        if (!existingPackage) {
            return json({
                success: false,
                error: 'Package not found in the current Tebex basket. Refresh the cart and try again.',
            }, 409);
        }
        await client.removePackage(session.basketId, packageId);
        const updatedBasket = await client.getBasket(session.basketId);
        const afterValidation = parseAuthoritativeBasketCommerce(updatedBasket);
        if (!afterValidation.ok) {
            return json({
                success: false,
                error: 'Tebex returned incomplete basket pricing after the update.',
                details: afterValidation.error,
            }, 502);
        }
        return json({ success: true, data: updatedBasket });
    }
    catch (error: any) {
        console.error('Error removing package from basket:', error);
        if (error?.body)
            console.dir(error.body, { depth: null });
        return json({
            success: false,
            error: error?.message || 'Failed to remove item from basket',
            details: error?.body || null,
        }, error?.status || 500);
    }
}
