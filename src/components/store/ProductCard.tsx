'use client';

import { useState, useRef } from 'react';
import { FaShoppingBasket, FaGift } from 'react-icons/fa';
import { Button } from '@/components/ui/Button';
import { ProductModal, type StoreProduct } from './ProductModal';
import {useSettings} from '@/context/SettingsContext';
import { GiftModal } from './GiftModal';
import { ProductImage } from './ProductImage';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { formatMoney } from '@/lib/money';
import { isCmsPreview } from '@/lib/cms/preview';

export function ProductCard({ product }: {
    product: StoreProduct;
}) {
    const [open, setOpen] = useState(false);
    const [giftOpen, setGiftOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const guard = useRef(false);

    const { addItem, isLoading } = useCart();
    const {store:{gifting}}=useSettings();
    const { isLoggedIn, openLoginModal } = useAuth();

    const canGift = gifting.enabled === true && !product.disableGifting;

    async function add() {
        if (isCmsPreview() || guard.current || isLoading || product.price === null || !product.currency)
            return;

        if (!isLoggedIn) {
            openLoginModal();
            return;
        }

        guard.current = true;
        setBusy(true);

        try {
            await addItem(product.id, product.name);
        } finally {
            guard.current = false;
            setBusy(false);
        }
    }

    return (
        <article className="ather-product">
            <button type="button" className="ather-product-details" aria-label={`View ${product.name} details`} onClick={() => setOpen(true)}>
                <span className="ather-product-art ather-product-image"><ProductImage src={product.image} alt=""/></span>
                <span className="ather-product-summary">
                    <span className="ather-product-name">{product.name}</span>
                    <span className="ather-product-price">{formatMoney(product.price, product.currency)}</span>
                </span>
            </button>
            <div className="ather-product-body">
                <div className="ather-product-actions">
                    <Button size="sm" className="ather-purchase-button" loading={busy} loadingLabel="Adding package to cart" disabled={isLoading || product.price === null || !product.currency} onClick={() => void add()}><FaShoppingBasket aria-hidden="true"/>Add to cart</Button>
                    {canGift && <Button size="sm" className="ather-gift-button" aria-label={`Gift ${product.name}`} title="Purchase as a gift" disabled={busy || isLoading || product.price === null || !product.currency} onClick={() => { if (isCmsPreview()) return; if (!isLoggedIn) { openLoginModal(); return; } setGiftOpen(true); }}><FaGift aria-hidden="true"/></Button>}
                </div>
            </div>
            {open && (
                <ProductModal
                    isOpen={open}
                    onClose={() => setOpen(false)}
                    product={product}
                />
            )}

            {giftOpen && (
                <GiftModal
                    product={product}
                    onClose={() => setGiftOpen(false)}
                />
            )}
        </article>
    );
}