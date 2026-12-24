function normalizeIPv4(value: string | null | undefined): string | null {
    if (!value)
        return null;
    let candidate = value.trim();
    if (candidate.toLowerCase().startsWith('::ffff:')) {
        candidate = candidate.slice(7);
    }
    const portMatch = candidate.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/);
    if (portMatch) {
        candidate = portMatch[1];
    }
    const parts = candidate.split('.');
    if (parts.length !== 4)
        return null;
    const octets = parts.map((part) => {
        if (!/^\d{1,3}$/.test(part))
            return NaN;
        return Number(part);
    });
    if (octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) {
        return null;
    }
    return octets.join('.');
}
function isPublicIPv4(ip: string): boolean {
    const [a, b] = ip.split('.').map(Number);
    if (a === 0)
        return false;
    if (a === 10)
        return false;
    if (a === 100 && b >= 64 && b <= 127)
        return false;
    if (a === 127)
        return false;
    if (a === 169 && b === 254)
        return false;
    if (a === 172 && b >= 16 && b <= 31)
        return false;
    if (a === 192 && b === 0)
        return false;
    const c = Number(ip.split('.')[2]);
    if ((a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113))
        return false;
    if (a === 192 && b === 168)
        return false;
    if (a === 198 && (b === 18 || b === 19))
        return false;
    if (a >= 224)
        return false;
    return true;
}
function firstPublicIPv4(value: string | null): string | null {
    if (!value)
        return null;
    for (const item of value.split(',')) {
        const ip = normalizeIPv4(item);
        if (ip && isPublicIPv4(ip))
            return ip;
    }
    return null;
}
export function getTrustedClientIPv4(request: Request): string | null {
    if (process.env.NODE_ENV === 'development') {
        const hostname = new URL(request.url).hostname;
        if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]') {
            const ip = normalizeIPv4(process.env.TEBEX_DEV_CUSTOMER_IPV4);
            if (ip && isPublicIPv4(ip))
                return ip;
        }
    }
    if (process.env.TRUST_CLOUDFLARE_PROXY === 'true') {
        const cloudflareIp = firstPublicIPv4(request.headers.get('cf-connecting-ip'));
        if (cloudflareIp)
            return cloudflareIp;
    }
    if (process.env.VERCEL) {
        return (firstPublicIPv4(request.headers.get('x-vercel-forwarded-for')) ??
            firstPublicIPv4(request.headers.get('x-forwarded-for')) ??
            firstPublicIPv4(request.headers.get('x-real-ip')));
    }
    if (process.env.TRUST_PROXY_HEADERS === 'true') {
        return (firstPublicIPv4(request.headers.get('x-forwarded-for')) ??
            firstPublicIPv4(request.headers.get('x-real-ip')));
    }
    return null;
}
