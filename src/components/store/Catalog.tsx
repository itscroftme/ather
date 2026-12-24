'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { normalizeCurrency } from '@/lib/money';
import { CategoryProducts } from './CategoryProducts';
import { Button } from '@/components/ui/Button';
import { CategoryDescription } from './CategoryDescription';
import { FaArrowRight, FaHome, FaAngleRight, FaChevronDown } from 'react-icons/fa';
import { useSettings } from '@/context/SettingsContext';
import { safeConfigHref } from '@/lib/config-links';
import { isCmsPreview } from '@/lib/cms/preview';
import { orderCategoryTree } from '@/lib/category-tree';
export type RawPackage = {
    id: number;
    name?: string;
    total_price?: number;
    currency?: unknown;
    description?: string;
    image?: string;
    icon?: string;
    disable_gifting?: boolean;
};
export type CatalogCategory = {
    id: number;
    name: string;
    slug?: string;
    description?: string | null;
    image_url?: string | null;
    order?: number;
    parent?: {
        id: number;
    } | null;
    packages?: RawPackage[];
};
function categoryPath(href: string) { try {
    return decodeURIComponent(href);
}
catch {
    return href;
} }
export function categorySlug(c: CatalogCategory) { return c.slug || c.name.toLowerCase().trim().replace(/\s+/g, '-'); }
export function normalizePackage(pkg: RawPackage, currency: string | null) { return { id: pkg.id, name: pkg.name || 'Unnamed package', price: typeof pkg.total_price === 'number' && Number.isFinite(pkg.total_price) && pkg.total_price >= 0 ? pkg.total_price : null, currency: normalizeCurrency(pkg.currency) ?? currency, disableGifting: pkg.disable_gifting === true, description: pkg.description || '', image: safeConfigHref(pkg.image) || safeConfigHref(pkg.icon) || '' }; }
function useCatalogData() {
    const { username } = useAuth();
    const { basketId } = useCart();
    const [categories, setCategories] = useState<CatalogCategory[]>([]);
    const [currency, setCurrency] = useState<string | null>(null);
    const [storeDescription, setStoreDescription] = useState('');
    const [storeError, setStoreError] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [attempt, retry] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setError('');
        setCategories([]);
        setCurrency(null);
        setStoreDescription('');
        setStoreError(false);
        const loadStore = fetch('/api/tebex/store', { signal: controller.signal, cache: 'no-store', credentials: isCmsPreview() ? 'omit' : 'same-origin' })
            .then(async response => {
                const store = await response.json();
                if (!response.ok || !store?.success || !store.data?.webstore)
                    throw new Error('Unable to load store information.');
                if (controller.signal.aborted) return;
                const webstore = store.data.webstore;
                setCurrency(normalizeCurrency(webstore.currency));
                setStoreDescription(typeof webstore.description === 'string' ? webstore.description : '');
            })
            .catch(() => { if (!controller.signal.aborted) setStoreError(true); });
        const loadCategories = fetch('/api/tebex/categories', { cache: 'no-store', signal: controller.signal, credentials: isCmsPreview() ? 'omit' : 'same-origin' })
            .then(async response => {
                const payload = await response.json();
                if (!response.ok || !payload?.success || !Array.isArray(payload.data))
                    throw new Error('Unable to load the store.');
                if (!controller.signal.aborted)
                    setCategories([...payload.data].sort((a, b) => (a.order ?? 99999) - (b.order ?? 99999)));
            })
            .catch(() => { if (!controller.signal.aborted) setError('Unable to load packages. Please try again.'); });
        Promise.all([loadStore, loadCategories]).finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [username, basketId, attempt]);
    return { categories, currency, storeDescription, storeError, loading, error, retry: () => retry(v => v + 1) };
}
const CatalogContext = createContext<ReturnType<typeof useCatalogData> | null>(null);
export function CatalogProvider({ children }: { children: ReactNode }) {
    const catalog = useCatalogData();
    return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}
export function useCatalog() {
    const catalog = useContext(CatalogContext);
    if (!catalog) throw new Error('CatalogProvider is required');
    return catalog;
}
export function CategoryNavigation({ categories }: { categories: CatalogCategory[] }) {
    const pathname = usePathname();
    const {store:{options}}=useSettings();
    const [expandedPath, setExpandedPath] = useState<string | null>(null);
    const expanded = expandedPath === pathname;
    const overrides = options.categoryIcons as Record<string, unknown>;
    const links = [{ href: '/store', label: 'Home', image: null as string | null, depth: 0 }, ...orderCategoryTree(categories).map(({category: c, depth}) => ({ href: `/store/${encodeURIComponent(categorySlug(c))}`, label: c.name, image: safeConfigHref(overrides?.[String(c.id)]) || safeConfigHref(c.image_url), depth }))];
    const isActive = (href: string) => pathname === href || pathname === categoryPath(href);
    const selected = links.find(link => isActive(link.href));
    return <nav aria-label="Store categories" className="ather-panel ather-category-nav">
      <div className="ather-category-title">Store categories</div>
      <button type="button" className="ather-category-mobile" aria-expanded={expanded} aria-controls="ather-category-links" onClick={() => setExpandedPath(expanded ? null : pathname)}><span><small>Browse store</small><strong>{selected?.label ?? 'Select a category'}</strong></span><FaChevronDown aria-hidden="true" className={expanded ? 'is-expanded' : ''}/></button>
      <div id="ather-category-links" className={`ather-category-scroll ${expanded ? 'is-expanded' : ''}`}>
        {links.map(({href, label, image, depth}) => {
          const active = isActive(href);
          return <Link key={href} href={href} aria-current={active ? 'page' : undefined} onClick={() => setExpandedPath(null)} className={`ather-category-button ${active ? 'is-current' : ''} ${depth ? 'is-child' : ''}`} style={{ paddingInlineStart: 10 + Math.min(depth,3)*8 }}><CategoryIcon key={`${href}:${image}`} src={image} home={href === '/store'}/><span className="min-w-0 flex-1">{label}</span><FaAngleRight className="ather-category-arrow" aria-hidden="true"/></Link>;
        })}
      </div>
    </nav>;
}
function CategoryIcon({ src, home }: { src: string | null; home: boolean }) {
    const [failed, setFailed] = useState(false);
    if (!home && (!src || failed)) return null;
    return <span className="ather-category-icon-slot" aria-hidden="true">
      {home ? <FaHome className="ather-category-icon"/> : src && !failed
        ? <img src={src} alt="" className="ather-category-icon ather-category-artwork" onError={() => setFailed(true)}/>
        : null}
    </span>;
}
export function CatalogState({ loading, error, retry }: {
    loading: boolean;
    error: string;
    retry: () => void;
}) { if (loading)
    return <div className="ather-grid" aria-label="Loading packages">{Array.from({ length: 4 }, (_, i) => <div key={i} className="ather-panel h-56 animate-pulse"/>)}</div>; if (error)
    return <div className="ather-panel p-6"><p role="alert" className="mb-4">{error}</p><Button onClick={retry}>Try again</Button></div>; return null; }
export function CatalogSection({ category, currency }: {
    category: CatalogCategory;
    currency: string | null;
}) { const packages = (category.packages ?? []).filter(pkg => Number.isFinite(pkg.id) && pkg.id > 0); if (!packages.length)
    return null; return <section className="space-y-4 sm:space-y-5"><div className="flex items-center justify-between gap-3"><div className="min-w-0"><h2 className="ather-category-heading break-words">{category.name}</h2><CategoryDescription description={category.description}/></div><Button size="sm" href={`/store/${encodeURIComponent(categorySlug(category))}`} className="shrink-0 ather-view-all">View all <FaArrowRight aria-hidden="true"/></Button></div><CategoryProducts products={packages.map(pkg => normalizePackage(pkg, currency))}/></section>; }
