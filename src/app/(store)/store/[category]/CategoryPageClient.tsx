'use client';
import { isCmsPreview } from '@/lib/cms/preview';
import { useEffect, useState } from 'react';
import { CatalogState, normalizePackage, type RawPackage } from '@/components/store/Catalog';
import { CategoryDescription } from '@/components/store/CategoryDescription';
import { CategoryProducts } from '@/components/store/CategoryProducts';
import type { StoreProduct } from '@/components/store/ProductModal';
import {useSettings} from '@/context/SettingsContext';
import {RankComparison} from '@/generated/rank-table';
import {addonActive} from '@/lib/cms/addon-installation';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { normalizeCurrency } from '@/lib/money';
export default function CategoryPageClient({ categoryId }: {
    categoryId: string;
}) {
    const {addonConfig}=useSettings();
    const rankConfig=addonActive('ranksTable',addonConfig.addons)?addonConfig.ranksTable.categories[categoryId]:undefined;
    const { username } = useAuth();
    const { basketId } = useCart();
    const [packages, setPackages] = useState<StoreProduct[]>([]);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);
    useEffect(() => { const c = new AbortController(); setLoading(true); setError(''); setPackages([]); setDescription(''); fetch(`/api/tebex/categories/${encodeURIComponent(categoryId)}`, { cache: 'no-store', signal: c.signal, credentials: isCmsPreview() ? 'omit' : 'same-origin' }).then(async (r) => { const d = await r.json(); if (!r.ok || !d.success || !d.data)
        throw new Error('Unable to load this category.'); if (c.signal.aborted)
        return; setName(typeof d.data.name === 'string' ? d.data.name : 'Category'); setDescription(typeof d.data.description === 'string' ? d.data.description : ''); const currency = normalizeCurrency(d.meta?.storeCurrency); setPackages((Array.isArray(d.data.packages) ? d.data.packages : []).filter((p: {
        id: number;
    }) => Number.isInteger(p.id) && p.id > 0).map((p: RawPackage) => normalizePackage(p, currency))); }).catch(() => { if (!c.signal.aborted)
        setError('Unable to load this category. Please try again.'); }).finally(() => { if (!c.signal.aborted)
        setLoading(false); }); return () => c.abort(); }, [categoryId, username, basketId, attempt]);
    const visible = packages;
    return <section className="ather-panel ather-section"><div className="flex items-end justify-between flex-wrap gap-4 mb-2"><div className="min-w-0"><h1 className="ather-category-heading break-words">{name || 'Category'}</h1>{!loading && !error && <CategoryDescription description={description}/>}</div></div><CatalogState loading={loading} error={error} retry={() => setAttempt(v => v + 1)}/>{!loading && !error && (visible.length ? (rankConfig?<RankComparison config={rankConfig} products={visible}/>:<CategoryProducts products={visible}/>) : <div className="ather-panel p-8 text-center text-text-muted">No packages are currently available in this category.</div>)}</section>;
}
