const ISO_CURRENCY = /^[A-Z]{3}$/;
export function normalizeCurrency(currency: unknown): string | null {
    if (typeof currency !== 'string')
        return null;
    const normalized = currency.trim().toUpperCase();
    return ISO_CURRENCY.test(normalized) ? normalized : null;
}
export function formatMoney(amount: number | string | null | undefined, currency: string | null | undefined): string {
    if (amount === null || amount === undefined || amount === '') {
        return '—';
    }
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount)) {
        return '—';
    }
    const safeAmount = numericAmount;
    const normalizedCurrency = normalizeCurrency(currency);
    if (!normalizedCurrency) {
        return '—';
    }
    try {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: normalizedCurrency,
            currencyDisplay: 'symbol',
        }).format(safeAmount);
    }
    catch {
        return `${safeAmount.toFixed(2)} ${normalizedCurrency}`;
    }
}
