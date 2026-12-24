export function safeConfigHref(value: unknown): string | null {
    if (typeof value !== 'string')
        return null;
    const href = value.trim();
    if (!href || /[\\\x00-\x20\x7f]/.test(href))
        return null;
    if (href.startsWith('/') && !href.startsWith('//'))
        return href;
    try {
        const url = new URL(href);
        return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
    }
    catch {
        return null;
    }
}
