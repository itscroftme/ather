type GiftAttempt = {
    package_id: number;
    quantity: 1;
    target_username_id: string;
};
async function sendGiftRequest(basketId: string, body: GiftAttempt): Promise<void> {
    const token = process.env.NEXT_PUBLIC_TEBEX_PUBLIC_TOKEN;
    const secret = process.env.TEBEX_PRIVATE_KEY;
    if (!token || !secret)
        throw new Error('Tebex credentials are not configured.');
    const response = await fetch(`https://headless.tebex.io/api/baskets/${encodeURIComponent(basketId)}/packages`, {
        method: 'POST',
        cache: 'no-store',
        redirect: 'error',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Basic ${Buffer.from(`${token}:${secret}`).toString('base64')}`,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
        const data: unknown = await response.json().catch(() => null);
        throw Object.assign(new Error(`Tebex API error ${response.status}`), {
            status: response.status,
            body: data,
        });
    }
}
export async function addTebexGift(basketId: string, packageId: number, options: {
    targetId: string;
}): Promise<void> {
    if (!options.targetId.trim())
        throw new Error('Missing recipient ID.');
    await sendGiftRequest(basketId, { package_id: packageId, quantity: 1, target_username_id: options.targetId });
}
export function giftErrorMessage(error: unknown, stage: string): string {
    const e = error as {
        status?: number;
        body?: any;
    };
    const body = e?.body;
    const fields = body && typeof body.errors === 'object' && body.errors !== null
        ? Object.values(body.errors).flat().filter(v => typeof v === 'string')
        : [];
    const candidates = [body?.detail, body?.message, body?.error, ...fields, body?.title];
    const raw = candidates.find(v => typeof v === 'string' && v.trim());
    const status = Number(e?.status);
    const safe = typeof raw === 'string' ? raw.replace(/[\x00-\x1f\x7f]/g, ' ').trim().slice(0, 240) : '';
    const secrets = [process.env.TEBEX_PRIVATE_KEY, process.env.NEXT_PUBLIC_TEBEX_PUBLIC_TOKEN].filter((v): v is string => !!v);
    let detail = safe;
    for (const secret of secrets)
        detail = detail.split(secret).join('[redacted]');
    const lc = detail.toLowerCase();
    if (lc.includes('user not found') || lc.includes('username not found') || lc.includes('player not found')) {
        return 'Tebex could not find that Minecraft player. Check the exact username, selected edition, and Geyser prefix if you use Bedrock.';
    }
    if (lc.includes('gift') && lc.includes('disabled')) {
        return 'This package cannot be gifted right now. Check the Tebex package gifting setting.';
    }
    if (detail)
        return `${stage}: ${detail}`;
    if (status === 404 && stage === 'Recipient validation')
        return 'Recipient validation: Tebex could not find that Minecraft player. Check the exact username and edition.';
    if (status === 400 || status === 422)
        return `${stage}: Tebex rejected the request (HTTP ${status}). Check the recipient, package gifting settings and required package options.`;
    return `${stage}: Tebex could not complete the request${Number.isInteger(status) && status >= 400 && status <= 599 ? ` (HTTP ${status})` : ''}.`;
}
