// Only the publishable (or legacy anon) key is used. Never use service_role.
export function cmsEnvironment() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
    if (!url || !key) return null;
    try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname))) return null;
        if (!key.startsWith('sb_publishable_')) {
            // Accept old anon JWTs, but explicitly reject secret/service-role keys.
            const payload = JSON.parse(Buffer.from(key.split('.')[1] || '', 'base64url').toString());
            if (payload.role !== 'anon') return null;
        }
        if (parsed.username || parsed.password || parsed.search || parsed.hash) return null;
        return { url: parsed.href.replace(/\/$/, ''), key };
    } catch { return null; }
}

export const cmsCookieOptions = {
    name: 'ather-admin-auth',
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
};

export function allowedAdminOrigin(request: Request) {
    try {
        const origin = request.headers.get('origin');
        const expected = process.env.NEXT_PUBLIC_SITE_URL?.trim() || new URL(request.url).origin;
        return !!origin && new URL(origin).origin === new URL(expected).origin;
    } catch { return false; }
}
