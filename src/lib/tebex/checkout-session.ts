import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
const COOKIE_NAME = 'coral_checkout_session';
const COOKIE_MAX_AGE = 60 * 60 * 24;
const MAX_SESSION_AGE_MS = COOKIE_MAX_AGE * 1000;
export interface CheckoutSessionPayload {
    checkoutId: string;
    basketId: string;
    username: string;
    createdAt: number;
}
function getSigningSecret(): string {
    const secret = process.env.BASKET_SESSION_SECRET || process.env.TEBEX_PRIVATE_KEY;
    if (!secret) {
        throw new Error('BASKET_SESSION_SECRET or TEBEX_PRIVATE_KEY is required for checkout sessions');
    }
    return secret;
}
function sign(value: string): string {
    return createHmac('sha256', getSigningSecret())
        .update(value)
        .digest('base64url');
}
function encodePayload(payload: CheckoutSessionPayload): string {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    return `${encoded}.${sign(encoded)}`;
}
function decodePayload(value: string): CheckoutSessionPayload | null {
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
        const checkoutId = typeof parsed?.checkoutId === 'string' ? parsed.checkoutId.trim() : '';
        const basketId = typeof parsed?.basketId === 'string' ? parsed.basketId.trim() : '';
        const username = typeof parsed?.username === 'string' ? parsed.username.trim() : '';
        const createdAt = Number(parsed?.createdAt);
        if (!checkoutId || !basketId || !username || !Number.isFinite(createdAt))
            return null;
        if (createdAt <= 0 || Date.now() - createdAt > MAX_SESSION_AGE_MS)
            return null;
        return { checkoutId, basketId, username, createdAt };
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
export function createCheckoutId(): string {
    return randomBytes(24).toString('base64url');
}
export function getCheckoutSession(request: Request): CheckoutSessionPayload | null {
    const cookie = readCookie(request, COOKIE_NAME);
    if (!cookie)
        return null;
    return decodePayload(cookie);
}
export function setCheckoutSession(response: NextResponse, basketId: string, username: string): CheckoutSessionPayload {
    const payload: CheckoutSessionPayload = {
        checkoutId: createCheckoutId(),
        basketId: basketId.trim(),
        username: username.trim(),
        createdAt: Date.now(),
    };
    response.cookies.set({
        name: COOKIE_NAME,
        value: encodePayload(payload),
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: COOKIE_MAX_AGE,
    });
    return payload;
}
export function clearCheckoutSession(response: NextResponse): void {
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
