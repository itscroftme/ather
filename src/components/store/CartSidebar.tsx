'use client';
import { useRef, useState } from 'react';
import { FaTimes, FaGift, FaUser, FaTag, FaShoppingBasket, FaArrowRight } from 'react-icons/fa';
import { Button } from '@/components/ui/Button';
import { StoreDialog } from '@/components/ui/StoreDialog';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { MinecraftPlayerImage } from '@/components/shared/MinecraftPlayerImage';
import { CartItem } from './CartItem';
import { CodeModal } from './CodeModal';
import {useSettings} from '@/context/SettingsContext';
import { formatMoney } from '@/lib/money';
type CodeType = 'coupon' | 'creator' | 'gift';
export function CartSidebar({ isOpen, onClose }: {
    isOpen: boolean;
    onClose: () => void;
}) {
    const { items, updateQuantity, removeItem, getItemCount, isLoading, basketSubtotal, basketTax, basketTotal, basketCurrency, basketPricingReady, basketPricingError, syncBasket, checkout, canCheckout, coupons, giftCards, creatorCode } = useCart();
    const { username, player } = useAuth();
    const {store:{options}}=useSettings();
    const [code, setCode] = useState<CodeType | null>(null);
    const [checkoutError, setCheckoutError] = useState('');
    const [checkingOut, setCheckingOut] = useState(false);
    const checkoutGuard = useRef(false);
    async function startCheckout() {
        if (checkoutGuard.current || isLoading) return;
        checkoutGuard.current = true;
        setCheckingOut(true);
        setCheckoutError('');
        try {
            if (!await checkout()) setCheckoutError('Checkout could not be started. Please refresh your cart and try again.');
        } finally {
            checkoutGuard.current = false;
            setCheckingOut(false);
        }
    }
    const count = getItemCount();
    const money = (v: number | null) => formatMoney(v, basketCurrency);
    const close = () => { setCode(null); setCheckoutError(''); onClose(); };
    const codes = [{ id: 'gift' as const, label: 'Gift card', icon: FaGift, applied: giftCards.length > 0, visible:options.showGiftCardInput }, { id: 'creator' as const, label: 'Creator code', icon: FaUser, applied: !!creatorCode, visible:options.showCreatorCodeInput }, { id: 'coupon' as const, label: 'Coupon', icon: FaTag, applied: coupons.length > 0, visible:options.showCouponInput }].filter(item=>item.visible||item.applied);
    return <StoreDialog open={isOpen} onClose={close} label="Shopping cart" drawer className="ather-cart-drawer"><div className="flex flex-col h-full min-h-0"><header className="ather-cart-header flex items-center justify-between gap-3"><div><h2 className="ather-cart-title">Your cart <span className="ather-cart-count-label">({count})</span></h2>{username && <div className="ather-cart-player flex items-center gap-2 break-all">{player && <MinecraftPlayerImage username={player.username} usernameId={player.usernameId} edition={player.edition} size={64} alt="" className="ather-cart-player-avatar"/>}<span>Player: {username}</span></div>}</div><button type="button" className="ather-icon-button" onClick={close} aria-label="Close cart"><FaTimes /></button></header><div className="ather-cart-list flex-1 min-h-0 overflow-y-auto" aria-busy={isLoading}>{basketPricingError ? <div className="p-4 rounded-xl bg-pageBg" role="alert"><p className="font-bold text-red-400">Cart pricing unavailable</p><p className="text-sm mt-2">{basketPricingError}</p><Button size="sm" className="mt-4" loading={isLoading} loadingLabel="Refreshing cart" onClick={() => void syncBasket()}>Refresh cart</Button></div> : isLoading && !items.length ? <div className="ather-cart-skeleton" role="status" aria-label="Loading cart">{[0,1,2].map(i=><div key={i} className="ather-featured-skeleton" aria-hidden="true"><span className="ather-skeleton"/><span><i className="ather-skeleton"/><i className="ather-skeleton"/></span></div>)}</div> : !items.length ? <div className="flex flex-col items-center text-center py-14 gap-4"><div className="size-20 rounded-2xl bg-surface grid place-items-center text-brand"><FaShoppingBasket className="size-9"/></div><h3 className="text-lg">Your cart is empty</h3><Button href="/store" onClick={close}>Browse packages</Button></div> : items.map(item => <CartItem key={item.id} item={item} onUpdateQuantity={updateQuantity} onRemove={removeItem} isLoading={isLoading} currency={basketCurrency}/>)}</div>{items.length > 0 && basketPricingReady && <div className="ather-cart-summary">{codes.length>0&&<div className="ather-cart-code-actions" style={{gridTemplateColumns:`repeat(${codes.length},minmax(0,1fr))`}}>{codes.map(({ id, label, icon: Icon, applied }) => <button key={id} type="button" className="ather-code-tile" disabled={isLoading} onClick={() => setCode(id)}><Icon aria-hidden="true"/><span className="ather-code-label">{label}{applied && <small>Applied</small>}</span></button>)}</div>}<div className="ather-cart-totals"><div className="flex justify-between gap-3"><span>Subtotal</span><span>{money(basketSubtotal)}</span></div>{basketTax !== null && basketTax > 0 && <div className="flex justify-between gap-3"><span>Tax</span><span>{money(basketTax)}</span></div>}<div className="ather-cart-total flex justify-between gap-3"><span>Total</span><span className="font-display text-brand">{money(basketTotal)}</span></div></div>{checkoutError && <p role="alert" className="text-sm text-red-400">{checkoutError}</p>}<Button className="ather-cart-checkout w-full" loading={checkingOut} loadingLabel="Starting checkout" disabled={!canCheckout || isLoading} onClick={() => void startCheckout()}>Proceed to checkout<FaArrowRight /></Button></div>}</div>{code && <CodeModal isOpen onClose={() => setCode(null)} type={code}/>}</StoreDialog>;
}
