import { NextResponse } from 'next/server';
import { allowedAdminOrigin } from '@/lib/cms/env';
import { createCmsServerClient } from '@/lib/cms/server';

export async function POST(request: Request) {
    const headers = { 'Cache-Control': 'private, no-store' };
    if (!allowedAdminOrigin(request)) return NextResponse.json({ message: 'Request not allowed.' }, { status: 403, headers });
    const client = await createCmsServerClient();
    if (client) {
        const { error } = await client.auth.signOut({ scope: 'local' });
        if (error) return NextResponse.json({ message: 'Unable to sign out. Try again.' }, { status: 503, headers });
    }
    return NextResponse.json({ message: 'Signed out.' }, { headers });
}
