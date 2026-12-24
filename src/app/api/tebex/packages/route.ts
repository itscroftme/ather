import { NextResponse } from 'next/server';
import { getTebexServerClient } from '@/lib/tebex/client';
import { getBasketSession } from '@/lib/tebex/basket-session';
import { getTrustedClientIPv4 } from '@/lib/http/client-ip';
export async function GET(request: Request) {
    try {
        const client = getTebexServerClient();
        const session = getBasketSession(request);
        const ipAddress = getTrustedClientIPv4(request) ?? undefined;
        const packages = await client.getPackages(session?.basketId, ipAddress);
        return NextResponse.json({ success: true, data: packages }, {
            headers: {
                'Cache-Control': 'private, no-store, max-age=0',
            },
        });
    }
    catch (error: any) {
        console.error('Error fetching Tebex packages:', error);
        return NextResponse.json({
            success: false,
            error: error?.message || 'Failed to fetch Tebex packages',
            details: error?.body || null,
        }, {
            status: error?.status || 500,
            headers: {
                'Cache-Control': 'private, no-store, max-age=0',
            },
        });
    }
}
