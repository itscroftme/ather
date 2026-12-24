import { NextResponse } from 'next/server';
import { getTebexServerClient } from '@/lib/tebex/client';
import { getBasketSession } from '@/lib/tebex/basket-session';
import { parseAuthoritativeBasketCommerce } from '@/lib/tebex/basket-commerce';
async function getInput(request: Request) {
    const session = getBasketSession(request);
    if (!session || !session.authenticated)
        return { error: 'Please authorize your Minecraft account with Tebex first' as const };
    const body = await request.json();
    const couponCode = typeof body?.couponCode === 'string' ? body.couponCode.trim() : '';
    if (!couponCode)
        return { error: 'couponCode is required' as const };
    return { basketId: session.basketId, couponCode };
}
export async function POST(request: Request) {
    try {
        const input = await getInput(request);
        if ('error' in input) {
            return NextResponse.json({ success: false, error: input.error }, { status: 400 });
        }
        const client = getTebexServerClient();
        await client.apply(input.basketId, 'coupons', { coupon_code: input.couponCode });
        const basket = await client.getBasket(input.basketId);
        const commerce = parseAuthoritativeBasketCommerce(basket);
        if (!commerce.ok) {
            return NextResponse.json({
                success: false,
                error: 'Tebex returned incomplete basket pricing after the update.',
                details: commerce.error,
            }, { status: 502 });
        }
        return NextResponse.json({ success: true, data: basket }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
    }
    catch (error: any) {
        return NextResponse.json({ success: false, error: error?.message || 'Failed to apply coupon', details: error?.body || null }, { status: error?.status || 400 });
    }
}
export async function DELETE(request: Request) {
    try {
        const input = await getInput(request);
        if ('error' in input) {
            return NextResponse.json({ success: false, error: input.error }, { status: 400 });
        }
        const client = getTebexServerClient();
        await client.remove(input.basketId, 'coupons', { coupon_code: input.couponCode });
        const basket = await client.getBasket(input.basketId);
        const commerce = parseAuthoritativeBasketCommerce(basket);
        if (!commerce.ok) {
            return NextResponse.json({
                success: false,
                error: 'Tebex returned incomplete basket pricing after the update.',
                details: commerce.error,
            }, { status: 502 });
        }
        return NextResponse.json({ success: true, data: basket }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
    }
    catch (error: any) {
        return NextResponse.json({ success: false, error: error?.message || 'Failed to remove coupon', details: error?.body || null }, { status: error?.status || 400 });
    }
}
