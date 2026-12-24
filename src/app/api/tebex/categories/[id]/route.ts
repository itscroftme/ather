import {resolveCatalogCategory} from '@/lib/tebex/category-lookup';
import {catalogUnavailable} from '@/lib/tebex/unavailable';
import { NextResponse } from 'next/server';
import { getTebexServerClient } from '@/lib/tebex/client';
import { getBasketSession } from '@/lib/tebex/basket-session';
import { getTrustedClientIPv4 } from '@/lib/http/client-ip';
export async function GET(request: Request, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        const { id } = await params;
        const client = getTebexServerClient();
        const session = getBasketSession(request);
        const ipAddress = getTrustedClientIPv4(request) ?? undefined;
        const result=await resolveCatalogCategory(()=>client.getCategories(true,undefined,session?.basketId,ipAddress),id);
        if(result.kind==='unavailable')return catalogUnavailable();
        if(result.kind==='missing'){
            return NextResponse.json({
                success: false,
                error: 'Category not found',
            }, {
                status: 404,
                headers: {
                    'Cache-Control': 'private, no-store, max-age=0',
                },
            });
        }
        const categoryData = await client.getCategory(result.category.id, true, undefined, session?.basketId, ipAddress);
        if(!categoryData)return catalogUnavailable();
        const webstore = await client.getWebstore();
        return NextResponse.json({
            success: true,
            data: categoryData,
            meta: {
                storeCurrency: webstore.currency ?? null,
            },
        }, {
            headers: {
                'Cache-Control': 'private, no-store, max-age=0',
            },
        });
    }
    catch {
        console.warn('[Ather] Tebex category unavailable');
        return catalogUnavailable();
    }
}
