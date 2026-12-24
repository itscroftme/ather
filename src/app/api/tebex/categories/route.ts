import {catalogUnavailable} from '@/lib/tebex/unavailable';
import { NextResponse } from 'next/server';
import { getTebexServerClient } from '@/lib/tebex/client';
import { getBasketSession } from '@/lib/tebex/basket-session';
import { getTrustedClientIPv4 } from '@/lib/http/client-ip';
export async function GET(request: Request) {
    try {
        const client = getTebexServerClient();
        const session = getBasketSession(request);
        const ipAddress = getTrustedClientIPv4(request) ?? undefined;
        const categories = await client.getCategories(true, undefined, session?.basketId, ipAddress);
        if(!Array.isArray(categories))return catalogUnavailable();
        return NextResponse.json({
            success: true,
            data: categories || [],
        }, {
            headers: {
                'Cache-Control': 'private, no-store, max-age=0',
            },
        });
    }
    catch {
        console.warn('[Ather] Tebex categories unavailable');
        return catalogUnavailable();
    }
}
