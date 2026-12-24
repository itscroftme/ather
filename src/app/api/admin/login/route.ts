import { NextResponse } from 'next/server';
import { allowedAdminOrigin } from '@/lib/cms/env';
import { createCmsServerClient, getAdminAccess } from '@/lib/cms/server';

function reply(message: string, status: number) {
    return NextResponse.json({ message }, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: Request) {
    if (!allowedAdminOrigin(request)) return reply('Request not allowed.', 403);
    const client = await createCmsServerClient();
    if (!client) return reply('Configure Supabase before signing in.', 503);

    let body: { email?: unknown; password?: unknown } | null;
    try { body = await request.json(); } catch { return reply('Invalid request.', 400); }
    if (typeof body?.email !== 'string' || typeof body?.password !== 'string' ||
        !body.email.trim() || body.email.length > 254 || !body.password || body.password.length > 1024) {
        return reply('Enter a valid email and password.', 400);
    }
    const { error } = await client.auth.signInWithPassword({ email: body.email.trim(), password: body.password });
    if (error) return reply(error.status === 429 ? 'Too many attempts. Please try again later.' : 'Unable to sign in. Check your credentials.', error.status === 429 ? 429 : 401);
    const access = await getAdminAccess(client);
    if (access.status !== 'authorized') {
        await client.auth.signOut({ scope: 'local' });
        return access.status === 'database-error'
            ? reply('Install the CMS database using setup.sql first.', 503)
            : reply('This account is not authorized to administer Ather.', 403);
    }
    return reply('Signed in.', 200);
}
