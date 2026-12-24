'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode, } from 'react';
import { isCmsPreview } from '@/lib/cms/preview';
import type { MinecraftEdition } from '@/lib/minecraft/identity';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { type AuthoritativeBasketItem as CartItem, parseAuthoritativeBasketCommerce, } from '@/lib/tebex/basket-commerce';
interface TebexCoupon {
    coupon_code: string;
    [key: string]: any;
}
interface TebexGiftCard {
    card_number: string | number;
    code?: string | number;
    [key: string]: any;
}
interface CartContextType {
    items: CartItem[];
    basketId: string | null;
    basketComplete: boolean | null;
    isLoading: boolean;
    couponCode: string | null;
    basketSubtotal: number | null;
    basketTax: number | null;
    basketTotal: number | null;
    basketPricingReady: boolean;
    basketPricingError: string | null;
    basketCurrency: string | null;
    coupons: TebexCoupon[];
    giftCards: TebexGiftCard[];
    creatorCode: string | null;
    addGift: (packageId: number, name: string, username: string, edition: MinecraftEdition) => Promise<{
        ok: boolean;
        error?: string;
    }>;
    addItem: (packageId: number, name: string) => Promise<boolean>;
    removeItem: (packageId: number) => Promise<void>;
    updateQuantity: (packageId: number, quantity: number) => Promise<void>;
    clearCart: () => Promise<void>;
    getItemCount: () => number;
    checkout: () => Promise<boolean>;
    canCheckout: boolean;
    syncBasket: () => Promise<void>;
    applyCoupon: (code: string) => Promise<boolean>;
    removeCoupon: (code: string) => Promise<boolean>;
    applyGiftCard: (cardNumber: string) => Promise<boolean>;
    removeGiftCard: (cardNumber: string) => Promise<boolean>;
    applyCreatorCode: (code: string) => Promise<boolean>;
    removeCreatorCode: (code: string) => Promise<boolean>;
}
const CartContext = createContext<CartContextType | undefined>(undefined);
export function CartProvider({ children }: {
    children: ReactNode;
}) {
    const [items, setItems] = useState<CartItem[]>([]);
    const [basketId, setBasketId] = useState<string | null>(null);
    const [basketComplete, setBasketComplete] = useState<boolean | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [couponCode, setCouponCode] = useState<string | null>(null);
    const [basketSubtotal, setBasketSubtotal] = useState<number | null>(null);
    const [basketTax, setBasketTax] = useState<number | null>(null);
    const [basketTotal, setBasketTotal] = useState<number | null>(null);
    const [basketPricingReady, setBasketPricingReady] = useState(false);
    const [basketPricingError, setBasketPricingError] = useState<string | null>(null);
    const [basketCurrency, setBasketCurrency] = useState<string | null>(null);
    const [coupons, setCoupons] = useState<TebexCoupon[]>([]);
    const [giftCards, setGiftCards] = useState<TebexGiftCard[]>([]);
    const [creatorCode, setCreatorCode] = useState<string | null>(null);
    const { username, refreshAuth } = useAuth();
    const { success, error, warning, info } = useToast();
    const syncingRef = useRef(false);
    const checkoutInFlightRef = useRef(false);
    const quantityMutationRef = useRef(false);
    const syncGenerationRef = useRef(0);
    const clearBasketView = useCallback(() => {
        setItems([]);
        setBasketId(null);
        setBasketComplete(null);
        setCouponCode(null);
        setBasketSubtotal(null);
        setBasketTax(null);
        setBasketTotal(null);
        setBasketPricingReady(false);
        setBasketPricingError(null);
        setBasketCurrency(null);
        setCoupons([]);
        setGiftCards([]);
        setCreatorCode(null);
    }, []);
    const applyBasket = useCallback((basket: any) => {
        if (!basket) {
            clearBasketView();
            return;
        }
        if (basket.complete === true) {
            clearBasketView();
            setBasketComplete(true);
            return;
        }
        const parsed = parseAuthoritativeBasketCommerce(basket);
        if (!parsed.ok) {
            const ident = typeof basket?.ident === 'string' && basket.ident.trim()
                ? basket.ident.trim()
                : null;
            setBasketId(ident);
            setBasketComplete(false);
            setItems([]);
            setBasketSubtotal(null);
            setBasketTax(null);
            setBasketTotal(null);
            setBasketCurrency(null);
            setBasketPricingReady(false);
            setBasketPricingError(parsed.error);
            setCoupons([]);
            setGiftCards([]);
            setCouponCode(null);
            setCreatorCode(null);
            console.error('[Cart] Rejected malformed Tebex basket:', parsed.error);
            return;
        }
        const commerce = parsed.value;
        setBasketId(commerce.ident);
        setBasketComplete(false);
        setItems(commerce.items);
        setBasketSubtotal(commerce.subtotal);
        setBasketTax(commerce.tax);
        setBasketTotal(commerce.total);
        setBasketCurrency(commerce.currency);
        setBasketPricingReady(true);
        setBasketPricingError(null);
        const tebexCoupons = Array.isArray(basket.coupons) ? basket.coupons : [];
        setCoupons(tebexCoupons);
        const firstCoupon = tebexCoupons[0];
        setCouponCode(typeof firstCoupon?.coupon_code === 'string' && firstCoupon.coupon_code.trim()
            ? firstCoupon.coupon_code
            : null);
        setGiftCards(Array.isArray(basket.giftcards) ? basket.giftcards : []);
        setCreatorCode(typeof basket.creator_code === 'string' && basket.creator_code.trim()
            ? basket.creator_code
            : null);
    }, [clearBasketView]);
    const fetchBasket = useCallback(async () => {
        const response = await fetch('/api/tebex/basket', {
            method: 'GET',
            cache: 'no-store',
            credentials: 'same-origin',
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
            throw new Error(data?.error || 'Failed to fetch basket');
        }
        return data.data ?? null;
    }, []);
    useEffect(() => {
        const generation = ++syncGenerationRef.current;
        if (isCmsPreview()) { clearBasketView(); setIsLoading(false); return; }
        try {
            for (let index = localStorage.length - 1; index >= 0; index -= 1) {
                const key = localStorage.key(index);
                if (key?.startsWith('cart:'))
                    localStorage.removeItem(key);
            }
        }
        catch { }
        if (!username) {
            clearBasketView();
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        void (async () => {
            try {
                const basket = await fetchBasket();
                if (syncGenerationRef.current !== generation)
                    return;
                applyBasket(basket);
            }
            catch {
                if (syncGenerationRef.current !== generation)
                    return;
                clearBasketView();
            }
            finally {
                if (syncGenerationRef.current === generation)
                    setIsLoading(false);
            }
        })();
    }, [username, fetchBasket, applyBasket, clearBasketView]);
    const syncBasket = useCallback(async () => {
        if (syncingRef.current || !username)
            return;
        syncingRef.current = true;
        setIsLoading(true);
        try {
            applyBasket(await fetchBasket());
        }
        catch {
            console.warn('[Cart] Could not sync Tebex basket.');
        }
        finally {
            syncingRef.current = false;
            setIsLoading(false);
        }
    }, [username, fetchBasket, applyBasket]);
    const addItem = async (packageId: number, name: string) => {
        if (!username) {
            warning('Please log in before adding a package.');
            return false;
        }
        if (quantityMutationRef.current || checkoutInFlightRef.current || isLoading)
            return false;
        quantityMutationRef.current = true;
        try {
            setIsLoading(true);
            const response = await fetch('/api/tebex/basket', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({ packageId }),
            });
            const data = await response.json();
            if (!response.ok || !data.success || !data.data) {
                if (data.resetSession) {
                    clearBasketView();
                    await refreshAuth();
                }
                else {
                    try {
                        applyBasket(await fetchBasket());
                    }
                    catch { }
                }
                throw new Error(data?.error || 'Failed to add item');
            }
            applyBasket(data.data);
            if (!parseAuthoritativeBasketCommerce(data.data).ok) {
                error('Package added, but basket pricing could not be verified. Refresh your cart.');
                return true;
            }
            success(`${name} added to cart`);
            return true;
        }
        catch (e) {
            error(e instanceof Error ? e.message : 'Failed to add item to cart. Please try again.');
            return false;
        }
        finally {
            quantityMutationRef.current = false;
            setIsLoading(false);
        }
    };
    const giftInFlight = useRef(false);
    const addGift = async (packageId: number, name: string, recipient: string, edition: MinecraftEdition) => {
        if (!username || giftInFlight.current || quantityMutationRef.current || checkoutInFlightRef.current || isLoading)
            return { ok: false, error: 'Please sign in or wait for the current cart operation.' };
        giftInFlight.current = true;
        quantityMutationRef.current = true;
        setIsLoading(true);
        try {
            const response = await fetch('/api/tebex/basket/gift', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ packageId, username: recipient, edition }) });
            const data = await response.json();
            if (!response.ok || !data.success || !data.data) {
                if (data.resetSession) {
                    clearBasketView();
                    await refreshAuth();
                }
                else {
                    try {
                        applyBasket(await fetchBasket());
                    }
                    catch { }
                }
                return { ok: false, error: typeof data.error === 'string' && data.error.trim() ? data.error.trim() : `Unable to add gift (HTTP ${response.status}).` };
            }
            applyBasket(data.data);
            success(`${name} gift added to cart`);
            return { ok: true };
        }
        catch {
            return { ok: false, error: 'Could not add gift. Refresh your cart before retrying.' };
        }
        finally {
            giftInFlight.current = false;
            quantityMutationRef.current = false;
            setIsLoading(false);
        }
    };
    const reconcileOnStalePackage = useCallback(async (data: any): Promise<boolean> => {
        const detail = String(data?.details?.detail || data?.detail || data?.error || '').toLowerCase();
        if (!detail.includes('package not found'))
            return false;
        try {
            applyBasket(await fetchBasket());
            return true;
        }
        catch {
            return false;
        }
    }, [fetchBasket, applyBasket]);
    const removeItem = async (packageId: number) => {
        if (!basketId)
            return;
        const removedItem = items.find(item => item.packageId === packageId);
        if (quantityMutationRef.current || checkoutInFlightRef.current || isLoading)
            return;
        quantityMutationRef.current = true;
        try {
            setIsLoading(true);
            const response = await fetch('/api/tebex/basket', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({ packageId }),
            });
            const data = await response.json();
            if (!response.ok || !data.success || !data.data) {
                if (await reconcileOnStalePackage(data))
                    return;
                throw new Error(data?.error || 'Failed to remove item');
            }
            applyBasket(data.data);
            if (removedItem)
                info(`${removedItem.name} removed from cart`);
        }
        catch {
            error('Failed to remove item from cart. Please try again.');
        }
        finally {
            quantityMutationRef.current = false;
            setIsLoading(false);
        }
    };
    const updateQuantity = async (packageId: number, quantity: number) => {
        if (quantity < 1) {
            await removeItem(packageId);
            return;
        }
        if (!basketId)
            return;
        if (quantityMutationRef.current || checkoutInFlightRef.current || isLoading)
            return;
        quantityMutationRef.current = true;
        try {
            setIsLoading(true);
            const response = await fetch('/api/tebex/basket', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({ packageId, quantity }),
            });
            const data = await response.json();
            if (!response.ok || !data.success || !data.data) {
                if (await reconcileOnStalePackage(data))
                    return;
                if (data.resetSession) {
                    clearBasketView();
                    await refreshAuth();
                }
                else {
                    try {
                        applyBasket(await fetchBasket());
                    }
                    catch { }
                }
                throw new Error(data?.error || 'Failed to update quantity');
            }
            applyBasket(data.data);
        }
        catch (e) {
            error(e instanceof Error ? e.message : 'Failed to update quantity. Please try again.');
        }
        finally {
            quantityMutationRef.current = false;
            setIsLoading(false);
        }
    };
    const applyCodeMutation = async (url: string, method: 'POST' | 'DELETE', body: Record<string, string>) => {
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(body),
        });
        const data = await response.json();
        if (!response.ok || !data.success || !data.data) {
            throw new Error(data?.error || 'Basket update failed');
        }
        applyBasket(data.data);
    };
    const applyCoupon = async (code: string): Promise<boolean> => {
        if (!basketId) {
            warning('Your cart is empty.');
            return false;
        }
        const normalizedCode = code.trim().toUpperCase();
        if (!normalizedCode) {
            warning('Please enter a coupon code.');
            return false;
        }
        if (coupons.some(c => String(c?.coupon_code || '').toUpperCase() === normalizedCode)) {
            info('Coupon already applied.');
            return false;
        }
        try {
            setIsLoading(true);
            await applyCodeMutation('/api/tebex/basket/coupon', 'POST', { couponCode: normalizedCode });
            success('Coupon applied successfully.');
            return true;
        }
        catch {
            error('Invalid or unavailable coupon code. Please check the code and try again.');
            return false;
        }
        finally {
            setIsLoading(false);
        }
    };
    const removeCoupon = async (code: string): Promise<boolean> => {
        if (!basketId)
            return false;
        const normalizedCode = code.trim().toUpperCase();
        if (!normalizedCode)
            return false;
        try {
            setIsLoading(true);
            await applyCodeMutation('/api/tebex/basket/coupon', 'DELETE', { couponCode: normalizedCode });
            info('Coupon removed successfully.');
            return true;
        }
        catch {
            error('Failed to remove coupon. Please try again.');
            return false;
        }
        finally {
            setIsLoading(false);
        }
    };
    const applyGiftCard = async (cardNumber: string): Promise<boolean> => {
        if (!basketId) {
            warning('Your cart is empty.');
            return false;
        }
        const normalizedCard = cardNumber.trim();
        if (!normalizedCard) {
            warning('Please enter a gift card number.');
            return false;
        }
        if (giftCards.some(card => String(card?.card_number || card?.code || '') === normalizedCard)) {
            info('Gift card already applied.');
            return false;
        }
        try {
            setIsLoading(true);
            await applyCodeMutation('/api/tebex/basket/giftcard', 'POST', { cardNumber: normalizedCard });
            success('Gift card applied successfully.');
            return true;
        }
        catch {
            error('Invalid or unavailable gift card. Please check the number and try again.');
            return false;
        }
        finally {
            setIsLoading(false);
        }
    };
    const removeGiftCard = async (cardNumber: string): Promise<boolean> => {
        if (!basketId)
            return false;
        const normalizedCard = cardNumber.trim();
        if (!normalizedCard)
            return false;
        try {
            setIsLoading(true);
            await applyCodeMutation('/api/tebex/basket/giftcard', 'DELETE', { cardNumber: normalizedCard });
            info('Gift card removed successfully.');
            return true;
        }
        catch {
            error('Failed to remove gift card. Please try again.');
            return false;
        }
        finally {
            setIsLoading(false);
        }
    };
    const applyCreatorCode = async (code: string): Promise<boolean> => {
        if (!basketId) {
            warning('Your cart is empty.');
            return false;
        }
        const normalizedCode = code.trim();
        if (!normalizedCode) {
            warning('Please enter a creator code.');
            return false;
        }
        if (creatorCode?.toLowerCase() === normalizedCode.toLowerCase()) {
            info('Creator code already applied.');
            return false;
        }
        try {
            setIsLoading(true);
            await applyCodeMutation('/api/tebex/basket/creator-code', 'POST', { creatorCode: normalizedCode });
            success('Creator code applied successfully.');
            return true;
        }
        catch {
            error('Invalid or unavailable creator code. Please check the code and try again.');
            return false;
        }
        finally {
            setIsLoading(false);
        }
    };
    const removeCreatorCode = async (code: string): Promise<boolean> => {
        if (!basketId)
            return false;
        const normalizedCode = code.trim();
        if (!normalizedCode)
            return false;
        try {
            setIsLoading(true);
            await applyCodeMutation('/api/tebex/basket/creator-code', 'DELETE', { creatorCode: normalizedCode });
            info('Creator code removed successfully.');
            return true;
        }
        catch {
            error('Failed to remove creator code. Please try again.');
            return false;
        }
        finally {
            setIsLoading(false);
        }
    };
    const clearCart = useCallback(async () => {
        if (isCmsPreview()) return;
        syncGenerationRef.current += 1;
        clearBasketView();
        try {
            await fetch('/api/tebex/basket/session', {
                method: 'DELETE',
                credentials: 'same-origin',
            });
        }
        catch {
            console.warn('[Cart] Could not clear basket session cookie.');
        }
    }, [clearBasketView]);
    const getItemCount = () => items.reduce((sum, item) => sum + Number(item.quantity), 0);
    const canCheckout = Boolean(username &&
        basketId &&
        basketComplete !== true &&
        items.length > 0 &&
        basketPricingReady);
    const checkout = async (): Promise<boolean> => {
        if (checkoutInFlightRef.current || quantityMutationRef.current || isLoading)
            return false;
        if (!username) {
            warning('Please log in before checking out.');
            return false;
        }
        if (!basketId || items.length === 0 || basketComplete === true) {
            warning('Your cart is empty.');
            return false;
        }
        if (!basketPricingReady) {
            error('Cart pricing could not be verified with Tebex. Please refresh your cart and try again.');
            return false;
        }
        checkoutInFlightRef.current = true;
        setIsLoading(true);
        try {
            const response = await fetch('/api/tebex/checkout', {
                method: 'POST',
                credentials: 'same-origin',
                cache: 'no-store',
                headers: {
                    Accept: 'application/json',
                },
            });
            const data = await response.json();
            if (!response.ok || !data?.success || typeof data?.checkoutUrl !== 'string') {
                throw new Error(data?.error || 'Failed to start checkout');
            }
            const checkoutUrl = data.checkoutUrl.trim();
            if (!checkoutUrl) {
                throw new Error('Tebex returned an empty checkout URL');
            }
            setBasketComplete(null);
            window.location.assign(checkoutUrl);
            return true;
        }
        catch (checkoutError) {
            console.error('[Cart] Failed to start checkout:', checkoutError);
            error(checkoutError instanceof Error && checkoutError.message
                ? checkoutError.message
                : 'Failed to start checkout. Please try again.');
            return false;
        }
        finally {
            checkoutInFlightRef.current = false;
            setIsLoading(false);
        }
    };
    return (<CartContext.Provider value={{
            items,
            basketId,
            basketComplete,
            isLoading,
            couponCode,
            basketSubtotal,
            basketTax,
            basketTotal,
            basketCurrency,
            basketPricingReady,
            basketPricingError,
            coupons,
            giftCards,
            creatorCode,
            addItem,
            addGift,
            removeItem,
            updateQuantity,
            clearCart,
            getItemCount,
            checkout,
            canCheckout,
            syncBasket,
            applyCoupon,
            removeCoupon,
            applyGiftCard,
            removeGiftCard,
            applyCreatorCode,
            removeCreatorCode,
        }}>
      {children}
    </CartContext.Provider>);
}
export function useCart() {
    const context = useContext(CartContext);
    if (context === undefined)
        throw new Error('useCart must be used within a CartProvider');
    return context;
}
