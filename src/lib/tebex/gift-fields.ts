export function readGiftRecipient(pkg: any): {
    id: string | null;
    username: string | null;
} | null {
    const value = pkg?.in_basket;
    const rawId = value?.gift_username_id;
    const id = typeof rawId === 'string' && rawId.trim() && rawId !== '0' ? rawId.trim() : typeof rawId === 'number' && Number.isSafeInteger(rawId) && rawId > 0 ? String(rawId) : null;
    const username = typeof value?.gift_username === 'string' && value.gift_username.trim() ? value.gift_username.trim() : null;
    return id || username ? { id, username } : null;
}
export function hasGiftMarker(pkg: any): boolean {
    const raw = pkg?.in_basket?.gift_username_id;
    return !!readGiftRecipient(pkg) || (raw != null && raw !== '' && raw !== 0 && raw !== '0');
}
