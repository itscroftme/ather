'use client';
import type { ReactNode } from 'react';
import { CategoryNavigation, CatalogProvider, useCatalog } from './Catalog';
import { usePathname } from 'next/navigation';
import { TopCustomers } from './TopCustomers';
import { RecentPayments } from './RecentPayments';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { MinecraftPlayerImage } from '@/components/shared/MinecraftPlayerImage';
import { FaChevronRight, FaUser } from 'react-icons/fa';
export function SharedCommerceLayout({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    if (pathname === '/auth/tebex/complete' || pathname === '/complete') return <div className="ather-container ather-transaction-page">{children}</div>;
    return <CatalogProvider><CommerceLayout>{children}</CommerceLayout></CatalogProvider>;
}
function CommerceLayout({ children }: { children: ReactNode }) {
    const { categories, loading, error, retry } = useCatalog();
    const { username, player, isLoggedIn, isAuthLoading, openLoginModal } = useAuth();
    const {store:{options}}=useSettings();
    return <main className="ather-container ather-commerce">
      <aside className="ather-sidebar" aria-label="Store sidebar">
        <button type="button" className="ather-account" onClick={openLoginModal} disabled={isAuthLoading} aria-busy={isAuthLoading} aria-label={isAuthLoading ? "Loading player account" : undefined}>
          {isAuthLoading ? <span className="ather-account-avatar ather-skeleton" aria-hidden="true"/> : isLoggedIn && player ? <MinecraftPlayerImage username={player.username} usernameId={player.usernameId} edition={player.edition} size={96} alt="" className="ather-account-player"/> : <span className="ather-account-avatar"><FaUser aria-hidden="true"/></span>}
          <span className="min-w-0 flex-1 text-left">{isAuthLoading ? <span className="ather-account-skeleton" aria-hidden="true"><span className="ather-skeleton"/><span className="ather-skeleton"/></span> : <><strong className={isLoggedIn ? "block truncate" : "block ather-account-guest"}>{isLoggedIn ? username : 'Welcome, Guest'}</strong><small>{isLoggedIn ? 'Switch player' : 'Log in to start shopping'}</small></>}</span><FaChevronRight aria-hidden="true"/>
        </button>
        <CategoryNavigation categories={categories}/>
        {error && !loading && <button type="button" className="ather-sidebar-retry" onClick={retry}>Retry loading categories</button>}
        <div className="ather-sidebar-widgets">{options.showTopCustomers && <TopCustomers/>}{options.showRecentPayments && <RecentPayments/>}</div>
      </aside>
      <div className="ather-main min-w-0">{children}</div>
    </main>;
}
