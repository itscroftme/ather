'use client';
import { useRef, useState } from 'react';
import { FaGift, FaTimes } from 'react-icons/fa';
import { StoreDialog } from '@/components/ui/StoreDialog';
import { Button } from '@/components/ui/Button';
import { useCart } from '@/context/CartContext';
import { useSettings } from '@/context/SettingsContext';
import { getAllowedEditions, getDefaultEdition, type MinecraftEdition } from '@/lib/minecraft/identity';
import { validateGiftUsername } from '@/lib/minecraft/gift-identity';
import { formatMoney } from '@/lib/money';
import { ProductImage } from './ProductImage';
import type { StoreProduct } from './ProductModal';
export function GiftModal({ product, onClose }: {
    product: StoreProduct;
    onClose: () => void;
}) {
    const { settings } = useSettings();
    const { addGift, isLoading } = useCart();
    const allowed = getAllowedEditions(settings.minecraftMode);
    const [edition, setEdition] = useState<MinecraftEdition>(getDefaultEdition(settings.minecraftMode));
    const [username, setUsername] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const guard = useRef(false);
    async function submit() {
        if (guard.current || isLoading)
            return;
        const value = username.trim();
        const validation = validateGiftUsername(value, edition);
        if (validation) {
            setError(validation);
            return;
        }
        guard.current = true;
        setBusy(true);
        setError('');
        try {
            const result = await addGift(product.id, product.name, value, edition);
            if (result.ok)
                onClose();
            else
                setError(result.error || 'Could not add gift.');
        }
        finally {
            guard.current = false;
            setBusy(false);
        }
    }
    return <StoreDialog open onClose={onClose} busy={busy} label="Gift a package" className="max-w-[520px]"><div className="relative p-5 sm:p-6"><button type="button" className="ather-icon-button absolute top-4 right-4" aria-label="Close gift dialog" disabled={busy} onClick={onClose}><FaTimes /></button><h2 className="flex items-center gap-2 text-lg sm:text-xl pr-8 mb-4"><FaGift className="text-brand shrink-0"/>Gift a package</h2><div className="ather-panel p-3 flex gap-3 items-center mb-5"><ProductImage src={product.image} alt="" className="size-14 object-contain shrink-0"/><div className="min-w-0 flex-1"><h3 className="text-sm break-words">{product.name}</h3><p className="text-xs text-text-muted mt-1">Purchase for another player</p></div><p className="font-display font-bold text-brand text-sm shrink-0">{formatMoney(product.price, product.currency)}</p></div><form className="space-y-4" onSubmit={e => { e.preventDefault(); void submit(); }}>{allowed.length > 1 && <fieldset><legend className="text-sm font-bold mb-2">Recipient’s Minecraft edition</legend><div className="grid grid-cols-2 gap-3">{allowed.map(value => <button key={value} type="button" disabled={busy} aria-pressed={edition === value} onClick={() => { setEdition(value); setError(''); }} className={`ather-edition ${edition === value ? 'is-selected' : ''}`}>{value === 'java' ? 'Java Edition' : 'Bedrock Edition'}</button>)}</div></fieldset>}<div><label className="block font-bold text-sm mb-2" htmlFor="gift-recipient">{edition === 'bedrock' ? 'Recipient gamertag' : 'Recipient username'}</label><input autoFocus id="gift-recipient" className="ather-field w-full" value={username} maxLength={64} autoComplete="off" spellCheck={false} disabled={busy} onChange={e => { setUsername(e.target.value); setError(''); }} placeholder={edition === 'bedrock' ? 'Enter recipient’s gamertag' : 'Enter recipient’s username'} aria-invalid={!!error}/>{error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}</div><Button type="submit" className="w-full mb-1" loading={busy} loadingLabel="Adding gift to cart" disabled={isLoading || !username.trim()}><FaGift />Add gift to cart</Button></form></div></StoreDialog>;
}
