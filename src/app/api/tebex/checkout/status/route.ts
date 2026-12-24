import { NextResponse } from 'next/server';
import { getTebexServerClient } from '@/lib/tebex/client';
import { getCheckoutSession } from '@/lib/tebex/checkout-session';

export const dynamic = 'force-dynamic';

const TRANSACTION_ID = /^tbx-[A-Za-z0-9-]+$/;

export async function GET(request: Request) {
    try {
        const checkout = getCheckoutSession(request);

        if (!checkout) {
            return NextResponse.json({
                success: false,
                status: 'missing_session',
                error: 'No recent checkout session was found'
            }, {
                status: 404,
                headers: {
                    'Cache-Control': 'no-store'
                }
            });
        }

        const url = new URL(request.url);
        const txnId = url.searchParams.get('txn-id')?.trim();

        const transactionId =
            txnId && TRANSACTION_ID.test(txnId) ? txnId : null;

        const basket = await getTebexServerClient().getBasket(
            checkout.basketId
        );

        const complete = basket?.complete === true;

        return NextResponse.json({
            success: true,
            status: complete ? 'complete' : 'pending',
            source: complete ? 'basket' : 'pending',
            transactionId,
            checkout: {
                id: checkout.checkoutId,
                username: checkout.username,
                createdAt: checkout.createdAt,
                complete
            },
            basket: basket || null
        }, {
            status: 200,
            headers: {
                'Cache-Control': 'no-store, no-cache, must-revalidate',
                ...(complete ? {} : { 'Retry-After': '2' })
            }
        });
    } catch (error: unknown) {
        const failure = error as {
            message?: string;
            body?: unknown;
            status?: number;
        } | null;

        const status = typeof failure?.status === 'number' &&
            Number.isInteger(failure.status) &&
            failure.status >= 400 &&
            failure.status <= 599
            ? failure.status
            : 500;

        return NextResponse.json({
            success: false,
            status: 'verification_error',
            error: failure?.message || 'Failed to verify checkout status',
            details: failure?.body || null
        }, {
            status,
            headers: {
                'Cache-Control': 'no-store'
            }
        });
    }
}