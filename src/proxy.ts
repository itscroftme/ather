import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { cmsCookieOptions, cmsEnvironment } from '@/lib/cms/env';

// Refresh sessions before the protected admin Server Component reads its cookies.
export async function proxy(request: NextRequest) {
    let response = NextResponse.next({ request });
    response.headers.set('Cache-Control', 'private, no-store');
    const env = cmsEnvironment();
    if (!env || !request.cookies.getAll().some(c => c.name.startsWith('ather-admin-auth'))) return response;
    const supabase = createServerClient(env.url, env.key, {
        cookieOptions: cmsCookieOptions,
        cookies: {
            getAll: () => request.cookies.getAll(),
            setAll(entries, headers) {
                entries.forEach(({ name, value }) => request.cookies.set(name, value));
                response = NextResponse.next({ request });
                entries.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
                Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
                response.headers.set('Cache-Control', 'private, no-store');
            },
        },
    });
    await supabase.auth.getUser();
    return response;
}

export const config = { matcher: ['/admin/:path*'] };
