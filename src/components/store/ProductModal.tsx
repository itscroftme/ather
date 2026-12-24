'use client';
import { useState, useRef } from 'react';
import { FaShoppingBasket, FaTimes, FaGift, FaInfoCircle } from 'react-icons/fa';
import { SafeRichText } from './SafeRichText';
import { Button } from '@/components/ui/Button';
import { StoreDialog } from '@/components/ui/StoreDialog';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { formatMoney } from '@/lib/money';
import {useSettings} from '@/context/SettingsContext';
import { GiftModal } from './GiftModal';
import { ProductImage } from './ProductImage';
export type StoreProduct = {
    id: number;
    name: string;
    price: number | null;
    currency: string | null;
    description?: string;
    image?: string;
    disableGifting?: boolean;
};
export function ProductModal({ isOpen, onClose, product }: {
    isOpen: boolean;
    onClose: () => void;
    product: StoreProduct;
}) {
    const { addItem, isLoading } = useCart();
    const {store:{gifting}}=useSettings();
    const [giftOpen, setGiftOpen] = useState(false);
    const { isLoggedIn, openLoginModal } = useAuth();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const guard = useRef(false);
    async function add() {
        if (guard.current || isLoading)
            return;
        if (!isLoggedIn) {
            onClose();
            openLoginModal();
            return;
        }
        guard.current = true;
        setBusy(true);
        setError('');
        try {
            if (await addItem(product.id, product.name))
                onClose();
            else
                setError('Unable to add this package. Please try again.');
        }
        finally {
            guard.current = false;
            setBusy(false);
        }
    }
    return (<>
      <StoreDialog open={isOpen && !giftOpen} onClose={onClose} busy={busy} label={product.name} className="max-w-[920px] ather-product-modal">
        <div className="relative">
          <button type="button" className="ather-icon-button absolute top-4 right-4 z-10" onClick={onClose} disabled={busy} aria-label="Close product details">
            <FaTimes />
          </button>
          <div className="grid md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <div className="p-5 sm:p-7 bg-surface flex flex-col justify-center min-w-0 rounded-t-[20px] md:rounded-l-[20px] md:rounded-tr-none">
              <div className="ather-product-modal-figure h-[8.5rem] sm:h-48 flex items-center justify-center">
                <ProductImage src={product.image} alt={product.name} className="w-auto h-auto max-w-[88%] max-h-[88%] min-w-0 min-h-0 object-contain" style={{ imageRendering: 'auto', filter: 'none' }}/>
              </div>
              <h2 className="mt-4 text-lg sm:text-xl break-words">{product.name}</h2>
              <p className="font-display font-bold text-xl text-brand mt-2">{formatMoney(product.price, product.currency)}</p>
              <Button loading={busy} loadingLabel="Adding package to cart" disabled={isLoading || product.price === null || !product.currency} onClick={() => void add()} className="mt-5 w-full ather-modal-purchase">
                <FaShoppingBasket />
                Add to cart
              </Button>
              {gifting.enabled && !product.disableGifting && (<Button variant="secondary" disabled={busy || isLoading || product.price === null || !product.currency} className="mt-3 w-full ather-modal-gift" onClick={() => {
                if (!isLoggedIn) {
                    onClose();
                    openLoginModal();
                    return;
                }
                setGiftOpen(true);
            }}>
                  <FaGift />
                  Purchase as a gift
                </Button>)}
              {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
            </div>
            <div className="p-5 sm:p-7 md:pt-14 min-w-0">
              <h3 className="text-base mb-4 flex items-center gap-2">
                <FaInfoCircle className="text-brand shrink-0" aria-hidden="true"/>
                Package details
              </h3>
              {product.description ? (<SafeRichText className="product-description break-words" html={product.description}/>) : (<p className="text-sm text-text-muted">No package description available.</p>)}
            </div>
          </div>
        </div>
      </StoreDialog>
      {giftOpen && <GiftModal product={product} onClose={() => setGiftOpen(false)}/>}
    </>);
}
