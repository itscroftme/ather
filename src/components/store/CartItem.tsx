'use client';
import { useRef, useState } from 'react';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { FaTrash, FaPlus, FaMinus, FaGift } from 'react-icons/fa';
import { formatMoney } from '@/lib/money';
import { ProductImage } from './ProductImage';
interface CartItemProps {
    item: {
        id: string;
        packageId: number;
        name: string;
        price: number;
        quantity: number;
        image?: string;
        gifted?: boolean;
        giftRecipient?: string;
        ambiguous?: boolean;
    };
    onUpdateQuantity: (packageId: number, quantity: number) => Promise<void>;
    onRemove: (packageId: number) => Promise<void>;
    isLoading?: boolean;
    compact?: boolean;
    currency: string | null;
}
export function CartItem({ item, onUpdateQuantity, onRemove, isLoading = false, currency }: CartItemProps) {
    const [pending, setPending] = useState<'minus' | 'plus' | 'remove' | null>(null);
    const guard = useRef(false);
    async function mutate(action: 'minus' | 'plus' | 'remove') {
        if (guard.current || isLoading || item.ambiguous) return;
        guard.current = true;
        setPending(action);
        try {
            if (action === 'remove') await onRemove(item.packageId);
            else await onUpdateQuantity(item.packageId, item.quantity + (action === 'plus' ? 1 : -1));
        } finally {
            guard.current = false;
            setPending(null);
        }
    }
    return (<div className="ather-panel ather-cart-item">
      <div className="ather-cart-item-media"><ProductImage src={item.image} alt="" className="ather-cart-item-art"/></div>
      <div className="ather-cart-item-main">
        <p className="ather-cart-item-name">{item.name}</p>
        {item.gifted && <p className="text-xs font-bold text-brand flex items-center gap-1 break-all"><FaGift className="shrink-0"/>Gift for {item.giftRecipient || "recipient in Tebex"}</p>}
        {item.ambiguous && <p className="text-xs text-text-muted">Multiple recipients — quantity controls unavailable for this package. Add more from the store, or review in Tebex checkout.</p>}
        <div className="ather-cart-quantity" aria-label={`Quantity for ${item.name}`}>
          <button type="button" aria-label={`Decrease ${item.name} quantity`} disabled={!!pending || isLoading || item.ambiguous || item.quantity <= 1} aria-busy={pending === "minus"} onClick={() => void mutate("minus")}>
            {pending === "minus" ? <LoadingSpinner/> : <FaMinus aria-hidden="true"/>}
          </button>
          <span className="tabular-nums" aria-label="Quantity">{item.quantity}</span>
          <button type="button" aria-label={`Increase ${item.name} quantity`} disabled={!!pending || isLoading || item.ambiguous} aria-busy={pending === "plus"} onClick={() => void mutate("plus")}>
            {pending === "plus" ? <LoadingSpinner/> : <FaPlus aria-hidden="true"/>}
          </button>
        </div>
      </div>
      <div className="ather-cart-item-side">
        <p className="ather-cart-item-price">{formatMoney(item.price, currency)}</p>
        <button type="button" className="ather-cart-remove" aria-label={`Remove ${item.name}`} disabled={!!pending || isLoading || item.ambiguous} aria-busy={pending === "remove"} onClick={() => void mutate("remove")}>
          {pending === "remove" ? <LoadingSpinner/> : <FaTrash aria-hidden="true"/>}
        </button>
      </div>
    </div>);
}
