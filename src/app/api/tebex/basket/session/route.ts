import { NextResponse } from 'next/server';
import { clearBasketSession } from '@/lib/tebex/basket-session';
export async function DELETE() {
    const response = NextResponse.json({ success: true });
    clearBasketSession(response);
    return response;
}
