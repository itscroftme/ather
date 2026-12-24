import 'server-only';
import { demoCredentials } from './demo';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { cmsCookieOptions, cmsEnvironment } from './env';

export async function createCmsServerClient() {
    const env = cmsEnvironment();
    if (!env) return null;
    const store = await cookies();
    return createServerClient(env.url, env.key, {
        cookieOptions: cmsCookieOptions,
        cookies: {
            getAll: () => store.getAll(),
            setAll: (entries) => {
                try {
                    entries.forEach(({ name, value, options }) => store.set(name, value, options));
                } catch {
                    // Server Components cannot modify cookies; ADMIN proxy refreshes sessions.
                }
            },
        },
        global: { fetch: (input, options) => fetch(input, { ...options, cache: 'no-store', signal: options?.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(8000)]) : AbortSignal.timeout(8000) }) },
    });
}

export type CmsServerClient = NonNullable<Awaited<ReturnType<typeof createCmsServerClient>>>;

/** Authorization is checked on the server and again by database RLS. */
export async function getAdminAccess(client: CmsServerClient) {
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user) return { status: 'signed-out' as const };
    const membership = await client.from('ather_admins').select('user_id').eq('user_id', user.id).maybeSingle();
    if (membership.error) return { status: 'database-error' as const };
    const demo = demoCredentials();
    if (demo && user.email?.toLowerCase() === demo.email.toLowerCase()) {
        if (membership.data) return { status: 'forbidden' as const };
        return { status: 'authorized' as const, user, readOnly: true };
    }
    if (!membership.data) return { status: 'forbidden' as const };
    return { status: 'authorized' as const, user, readOnly: false };
}

/** Public read-only client. No admin session or privileged secret is forwarded. */
export function createCmsPublicClient() {
    const env = cmsEnvironment();
    if (!env) return null;
    return createClient(env.url, env.key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { fetch: (input, options) => fetch(input, { ...options, cache: 'no-store', signal: options?.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(8000)]) : AbortSignal.timeout(8000) }) },
    });
}
