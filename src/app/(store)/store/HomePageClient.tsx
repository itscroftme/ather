'use client';
import { useState } from 'react';
import { FaChevronRight, FaCube } from 'react-icons/fa';
import { CatalogState, useCatalog, normalizePackage } from '@/components/store/Catalog';
import { CommunityGoal } from '@/components/store/CommunityGoal';
import { ProductImage } from '@/components/store/ProductImage';
import { ProductModal, type StoreProduct } from '@/components/store/ProductModal';
import { SafeRichText } from '@/components/store/SafeRichText';
import { useSettings } from '@/context/SettingsContext';
import { selectFeatured } from '@/lib/cms/store-schema';
import { formatMoney } from '@/lib/money';

export default function HomePageClient() {
    const { categories, currency, storeDescription, storeError, loading, error, retry } = useCatalog();
    const {store:{options}}=useSettings();
    const [selected, setSelected] = useState<StoreProduct | null>(null);
    const featured=selectFeatured(categories.flatMap(c=>c.packages??[]),options).map(p=>normalizePackage(p,currency));
    return <>
        {options.showFeaturedPackages && (loading || error || featured.length > 0) && <section className="ather-panel ather-section ather-featured-section">
            <h2>{options.featuredTitle}</h2>
            {loading ? <div className="ather-featured-grid" role="status" aria-label="Loading packages">{Array.from({length:Math.min(options.featuredLimit,4)},(_,i)=><div className="ather-featured-skeleton" key={i} aria-hidden="true"><span className="ather-skeleton"/><span><i className="ather-skeleton"/><i className="ather-skeleton"/></span></div>)}</div> : <CatalogState loading={false} error={error} retry={retry}/>}
            {!loading && !error && <div className="ather-featured-grid">{featured.map(p => <button type="button" key={p.id} className="ather-featured" onClick={() => setSelected(p)}><span className="ather-featured-art" aria-hidden="true"><ProductImage src={p.image} alt=""/><FaCube/></span><span className="min-w-0 flex-1 text-left"><strong>{p.name}</strong><small>{formatMoney(p.price, p.currency)}</small></span><FaChevronRight aria-hidden="true"/></button>)}</div>}
        </section>}
        {options.showStoreDescription && !loading && storeDescription.trim() && <section className="ather-panel ather-section ather-store-copy"><SafeRichText html={storeDescription} className="store-description"/></section>}
        {options.showStoreDescription && !loading && storeError && <section className="ather-panel ather-section"><p role="alert">Unable to load the store description.</p><button type="button" onClick={retry} className="text-brand self-start">Try again</button></section>}
        {options.showCommunityGoal && <CommunityGoal/>}
        {selected && <ProductModal product={selected} isOpen onClose={() => setSelected(null)}/>}
    </>;
}
