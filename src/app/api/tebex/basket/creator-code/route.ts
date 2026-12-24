import { NextResponse } from 'next/server';
import { getTebexServerClient } from '@/lib/tebex/client';
import { getBasketSession } from '@/lib/tebex/basket-session';
import { parseAuthoritativeBasketCommerce } from '@/lib/tebex/basket-commerce';
async function getInput(request: Request) {
    const session = getBasketSession(request);
    if (!session || !session.authenticated)
        return { error: 'Please authorize your Minecraft account with Tebex first' as const };
    const body = await request.json();
    const creatorCode = typeof body?.creatorCode === 'string' ? body.creatorCode.trim() : '';
    if (!creatorCode)
        return { error: 'creatorCode is required' as const };
    return { basketId: session.basketId, creatorCode };
}
export async function POST(request: Request) {
    try {
        const input = await getInput(request);
        if ('error' in input)
            return NextResponse.json({ success: false, error: input.error }, { status: 400 });
        const client = getTebexServerClient();
        await client.apply(input.basketId, 'creator-codes', { creator_code: input.creatorCode });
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
        return NextResponse.json({ success: false, error: error?.message || 'Failed to apply creator code', details: error?.body || null }, { status: error?.status || 400 });
    }
}
export async function DELETE(request: Request) {
    try {
        const input = await getInput(request);
        if ('error' in input)
            return NextResponse.json({ success: false, error: input.error }, { status: 400 });
        const client = getTebexServerClient();
        await client.remove(input.basketId, 'creator-codes', { creator_code: input.creatorCode });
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
        return NextResponse.json({ success: false, error: error?.message || 'Failed to remove creator code', details: error?.body || null }, { status: error?.status || 400 });
    }
}
