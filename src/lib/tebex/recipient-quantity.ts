import { hasGiftMarker, readGiftRecipient } from './gift-fields';
export type Recipient = {
    id: string | null;
    username: string | null;
};
type Row = {
    packageId: number;
    quantity: number;
    recipient: Recipient | null;
};
function rows(basket: any): Row[] | null {
    if (!Array.isArray(basket?.packages) || basket.complete === true)
        return null;
    const result: Row[] = [];
    for (const p of basket.packages) {
        const packageId = Number(p?.id), quantity = Number(p?.in_basket?.quantity);
        const recipient = readGiftRecipient(p);
        if (!Number.isSafeInteger(packageId) || packageId < 1 || !Number.isSafeInteger(quantity) || quantity < 1 || (hasGiftMarker(p) && !recipient))
            return null;
        result.push({ packageId, quantity, recipient });
    }
    return result;
}
function key(row: Row): string {
    return JSON.stringify([row.packageId, row.recipient?.id ?? null, row.recipient?.username?.toLowerCase() ?? null]);
}
function totals(list: Row[]): string {
    const map = new Map<string, number>();
    for (const r of list)
        if (r.quantity)
            map.set(key(r), (map.get(key(r)) ?? 0) + r.quantity);
    return JSON.stringify([...map.entries()].sort(([a], [b]) => a.localeCompare(b)));
}
function sameBasket(before: any, after: any): boolean {
    return !!before?.ident && before.ident === after?.ident && String(before.username_id) === String(after.username_id);
}
export function sameRecipientQuantities(before: any, after: any): boolean {
    const a = rows(before), b = rows(after);
    return sameBasket(before, after) && !!a && !!b && totals(a) === totals(b);
}
export function canVerifyRecipients(basket: any): boolean { return rows(basket) !== null; }
export function verifyRecipientAdd(before: any, after: any, packageId: number, target: Recipient | null): boolean {
    const a = rows(before), b = rows(after);
    if (!sameBasket(before, after) || !a || !b)
        return false;
    return b.some((r, i) => {
        if (r.packageId !== packageId)
            return false;
        if (target === null ? r.recipient !== null : !r.recipient ||
            (r.recipient.id !== null && r.recipient.id !== target.id) ||
            (r.recipient.username !== null && r.recipient.username.toLowerCase() !== target.username?.toLowerCase()))
            return false;
        return totals(a) === totals(b.map((v, j) => j === i ? { ...v, quantity: v.quantity - 1 } : v));
    });
}
export function verifyUniqueQuantity(before: any, after: any, packageId: number, quantity: number): boolean {
    const a = rows(before), b = rows(after);
    if (!sameBasket(before, after) || !a || !b || a.filter(r => r.packageId === packageId).length !== 1 || b.filter(r => r.packageId === packageId).length !== 1)
        return false;
    return totals(a.map(r => r.packageId === packageId ? { ...r, quantity } : r)) === totals(b);
}
