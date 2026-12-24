import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import type { MinecraftEdition, MinecraftMode } from '@/lib/minecraft/identity';
const COOKIE_NAME = 'coral_basket_session';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
export interface BasketSessionPayload {
    basketId: string;
    username: string;
    authenticated: boolean;
    authState: string | null;
    minecraftEdition: MinecraftEdition | null;
    minecraftMode: MinecraftMode | null;
    geyserPrefix?: string | null;
}
function getSigningSecret(): string {
    const secret = process.env.BASKET_SESSION_SECRET || process.env.TEBEX_PRIVATE_KEY;
    if (!secret) {
        throw new Error('BASKET_SESSION_SECRET or TEBEX_PRIVATE_KEY is required for basket sessions');
    }
    return secret;
}
function sign(value: string): string {
    return createHmac('sha256', getSigningSecret())
        .update(value)
        .digest('base64url');
}
function encodePayload(payload: BasketSessionPayload): string {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    return `${encoded}.${sign(encoded)}`;
}
function isMinecraftEdition(value: unknown): value is MinecraftEdition {
    return value === 'java' || value === 'bedrock';
}
function isMinecraftMode(value: unknown): value is MinecraftMode {
    return value === 'java' || value === 'bedrock' || value === 'geyser';
}
function decodePayload(value: string): BasketSessionPayload | null {
    const [encoded, suppliedSignature, ...rest] = value.split('.');
    if (!encoded || !suppliedSignature || rest.length > 0)
        return null;
    const expectedSignature = sign(encoded);
    const supplied = Buffer.from(suppliedSignature);
    const expected = Buffer.from(expectedSignature);
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
        return null;
    }
    try {
        const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
        const basketId = typeof parsed?.basketId === 'string' ? parsed.basketId.trim() : '';
        const username = typeof parsed?.username === 'string' ? parsed.username.trim() : '';
        if (!basketId || !username)
            return null;
        const authenticated = parsed?.authenticated === true;
        const authState = typeof parsed?.authState === 'string' && parsed.authState.trim()
            ? parsed.authState.trim()
            : null;
        const minecraftEdition = isMinecraftEdition(parsed?.minecraftEdition)
            ? parsed.minecraftEdition
            : null;
        const minecraftMode = isMinecraftMode(parsed?.minecraftMode)
            ? parsed.minecraftMode
            : null;
        return {
            basketId,
            username,
            authenticated,
            authState,
            minecraftEdition,
            minecraftMode,
            geyserPrefix: typeof parsed?.geyserPrefix === 'string' ? parsed.geyserPrefix : null,
        };
    }
    catch {
        return null;
    }
}
function readCookie(request: Request, name: string): string | null {
    const header = request.headers.get('cookie');
    if (!header)
        return null;
    for (const pair of header.split(';')) {
        const separator = pair.indexOf('=');
        if (separator < 0)
            continue;
        const key = pair.slice(0, separator).trim();
        if (key !== name)
            continue;
        const rawValue = pair.slice(separator + 1).trim();
        try {
            return decodeURIComponent(rawValue);
        }
        catch {
            return rawValue;
        }
    }
    return null;
}
export function createBasketAuthState(): string {
    return randomBytes(32).toString('base64url');
}
export function getBasketSession(request: Request): BasketSessionPayload | null {
    const cookie = readCookie(request, COOKIE_NAME);
    if (!cookie)
        return null;
    return decodePayload(cookie);
}
export function setBasketSession(response: NextResponse, basketId: string, username: string, options?: {
    authenticated?: boolean;
    authState?: string | null;
    minecraftEdition?: MinecraftEdition | null;
    minecraftMode?: MinecraftMode | null;
    geyserPrefix?: string | null;
}): void {
    response.cookies.set({
        name: COOKIE_NAME,
        value: encodePayload({
            basketId: basketId.trim(),
            username: username.trim(),
            authenticated: options?.authenticated === true,
            authState: options?.authState?.trim() || null,
            minecraftEdition: options?.minecraftEdition ?? null,
            minecraftMode: options?.minecraftMode ?? null,
            geyserPrefix: options?.geyserPrefix ?? null,
        }),
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: COOKIE_MAX_AGE,
    });
}
export function clearBasketSession(response: NextResponse): void {
    response.cookies.set({
        name: COOKIE_NAME,
        value: '',
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 0,
    });
}
