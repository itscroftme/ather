import { readGiftRecipient, hasGiftMarker } from './gift-fields';
import { normalizeCurrency } from '@/lib/money';
export interface AuthoritativeBasketItem {
    id: string;
    packageId: number;
    name: string;
    price: number;
    quantity: number;
    image?: string;
    giftRecipient?: string;
    gifted?: boolean;
    ambiguous?: boolean;
}
export interface AuthoritativeBasketCommerce {
    ident: string;
    currency: string;
    subtotal: number;
    tax: number;
    total: number;
    items: AuthoritativeBasketItem[];
}
export type BasketCommerceResult = {
    ok: true;
    value: AuthoritativeBasketCommerce;
} | {
    ok: false;
    error: string;
};
function nonNegativeMoney(value: unknown): number | null {
    if (value === null || value === undefined || value === '')
        return null;
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric < 0)
        return null;
    return numeric;
}
function positiveInteger(value: unknown): number | null {
    if (value === null || value === undefined || value === '')
        return null;
    const numeric = Number(value);
    if (!Number.isInteger(numeric) || numeric < 1)
        return null;
    return numeric;
}
export function parseAuthoritativeBasketCommerce(basket: unknown): BasketCommerceResult {
    if (!basket || typeof basket !== 'object') {
        return { ok: false, error: 'Tebex returned an invalid basket object.' };
    }
    const value = basket as Record<string, any>;
    const ident = typeof value.ident === 'string' ? value.ident.trim() : '';
    if (!ident) {
        return { ok: false, error: 'Tebex basket identifier is missing.' };
    }
    const currency = normalizeCurrency(value.currency);
    if (!currency) {
        return { ok: false, error: 'Tebex basket currency is missing or invalid.' };
    }
    const subtotal = nonNegativeMoney(value.base_price);
    const tax = nonNegativeMoney(value.sales_tax);
    const total = nonNegativeMoney(value.total_price);
    if (subtotal === null || tax === null || total === null) {
        return {
            ok: false,
            error: 'Tebex basket totals are missing or invalid.',
        };
    }
    if (!Array.isArray(value.packages)) {
        return { ok: false, error: 'Tebex basket packages are missing or invalid.' };
    }
    const rawPackages = value.packages;
    const items: AuthoritativeBasketItem[] = [];
    for (const rawPackage of rawPackages) {
        const packageId = Number(rawPackage?.id);
        if (!Number.isInteger(packageId) || packageId <= 0) {
            return {
                ok: false,
                error: 'Tebex returned a basket package with an invalid package ID.',
            };
        }
        const inBasket = rawPackage?.in_basket;
        if (!inBasket || typeof inBasket !== 'object') {
            return {
                ok: false,
                error: `Tebex basket package ${packageId} is missing in_basket data.`,
            };
        }
        const price = nonNegativeMoney(inBasket.price);
        const quantity = positiveInteger(inBasket.quantity);
        if (price === null) {
            return {
                ok: false,
                error: `Tebex basket package ${packageId} is missing its basket price.`,
            };
        }
        if (quantity === null) {
            return {
                ok: false,
                error: `Tebex basket package ${packageId} is missing its basket quantity.`,
            };
        }
        const gift = readGiftRecipient(rawPackage);
        const ambiguous = rawPackages.filter(p => Number(p?.id) === packageId).length > 1;
        items.push({
            id: ambiguous ? `${packageId}-${items.length}` : String(packageId),
            giftRecipient: gift?.username || gift?.id || undefined,
            gifted: hasGiftMarker(rawPackage),
            ambiguous,
            packageId,
            name: typeof rawPackage?.name === 'string' && rawPackage.name.trim()
                ? rawPackage.name.trim()
                : 'Unknown Product',
            price,
            quantity,
            image: typeof rawPackage?.image === 'string' && rawPackage.image.trim()
                ? rawPackage.image
                : undefined,
        });
    }
    return {
        ok: true,
        value: {
            ident,
            currency,
            subtotal,
            tax,
            total,
            items,
        },
    };
}
