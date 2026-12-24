import { NextResponse } from 'next/server';
import { getTebexServerClient } from '@/lib/tebex/client';
import { getBasketSession } from '@/lib/tebex/basket-session';
import { setCheckoutSession } from '@/lib/tebex/checkout-session';
import { parseAuthoritativeBasketCommerce } from '@/lib/tebex/basket-commerce';
export async function POST(request: Request) {
    try {
        const session = getBasketSession(request);
        if (!session || !session.authenticated) {
            return NextResponse.json({ success: false, error: 'Please authorize your Minecraft account with Tebex first' }, { status: 401 });
        }
        const basket = await getTebexServerClient().getBasket(session.basketId);
        if (!basket || basket.complete === true) {
            return NextResponse.json({ success: false, error: 'This basket is no longer available for checkout' }, { status: 409 });
        }
        const commerce = parseAuthoritativeBasketCommerce(basket);
        if (!commerce.ok) {
            console.error('[P0-9] Refusing checkout for malformed Tebex basket:', commerce.error);
            return NextResponse.json({
                success: false,
                error: 'Unable to verify Tebex basket pricing. Please refresh your cart and try again.',
                details: commerce.error,
            }, { status: 502 });
        }
        if (commerce.value.items.length === 0) {
            return NextResponse.json({ success: false, error: 'Cannot checkout an empty basket' }, { status: 400 });
        }
        const checkoutUrl = basket.links?.checkout;
        if (typeof checkoutUrl !== 'string' || !checkoutUrl.trim()) {
            return NextResponse.json({ success: false, error: 'Checkout URL not found for this basket' }, { status: 400 });
        }
        const response = NextResponse.json({
            success: true,
            checkoutUrl,
        }, {
            headers: {
                'Cache-Control': 'private, no-store, max-age=0',
            },
        });
        setCheckoutSession(response, session.basketId, session.username);
        return response;
    }
    catch (error: any) {
        if (error?.body)
            console.dir(error.body, { depth: null });
        return NextResponse.json({
            success: false,
            error: error?.message || 'Failed to get checkout URL',
            details: error?.body || null,
        }, { status: error?.status || 500 });
    }
}
