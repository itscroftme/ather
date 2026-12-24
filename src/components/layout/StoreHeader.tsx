'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { FaHome, FaShoppingBasket, FaSignOutAlt, FaUser, FaChevronDown } from 'react-icons/fa';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useStoreUI } from '@/context/StoreUIContext';
import { LoginModal } from '@/components/store/LoginModal';
import { Button } from '@/components/ui/Button';
import { MinecraftPlayerImage } from '@/components/shared/MinecraftPlayerImage';
export function StoreHeader() {
    const { player, username, isLoggedIn, isAuthLoading, logout, isLoginModalOpen, openLoginModal, closeLoginModal } = useAuth();
    const { getItemCount } = useCart();
    const { openCart } = useStoreUI();
    const [account, setAccount] = useState(false);
    const dropdown = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        const close = (e: PointerEvent) => { if (!dropdown.current?.contains(e.target as Node)) setAccount(false); };
        const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && account && !document.querySelector('dialog[open]')) { setAccount(false); trigger.current?.focus(); } };
        document.addEventListener('pointerdown', close);
        document.addEventListener('keydown', escape);
        return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
    }, [account]);
    return <>
      <header className="ather-header-wrap ather-store-header-wrap"><div className="ather-container">
        <div className="ather-header ather-store-header">
          <Link href="/" className="ather-back-home"><FaHome aria-hidden="true"/><span>Home</span></Link>
          <div className="ather-header-actions">
            <div className="relative" ref={dropdown}>
              {isLoggedIn && player && username ? <>
                <Button ref={trigger} variant="secondary" size="sm" className="ather-header-account" aria-label="Player account" aria-expanded={account} aria-controls={account ? 'ather-account-menu' : undefined} onClick={() => setAccount(v => !v)}>
                  <MinecraftPlayerImage username={player.username} usernameId={player.usernameId} edition={player.edition} renderType="FACE" size={96} alt="" className="size-7 rounded object-cover"/><span className="ather-account-name truncate">{username}</span><FaChevronDown className="ather-account-chevron" aria-hidden="true"/>
                </Button>
                {account && <div id="ather-account-menu" className="ather-panel ather-account-menu"><p className="font-bold truncate px-3 py-2 text-text-heading">{username}</p><button className="ather-account-menu-item" onClick={() => { setAccount(false); openLoginModal(); }}>Switch account</button><button className="ather-account-menu-item text-red-400" onClick={() => { setAccount(false); void logout(); }}><FaSignOutAlt aria-hidden="true"/> Logout</button></div>}
              </> : <Button size="sm" variant="secondary" loading={isAuthLoading} loadingLabel="Loading player account" onClick={openLoginModal} className="ather-header-account" aria-label="Login"><FaUser aria-hidden="true"/><span className="ather-account-name">Login</span></Button>}
            </div>
            <Button size="sm" onClick={() => { setAccount(false); openCart(); }} className="ather-header-cart" aria-label={`Open cart, ${getItemCount()} items`}><FaShoppingBasket aria-hidden="true"/><span className="ather-cart-label">Cart</span><span className="ather-cart-count">{getItemCount()}</span></Button>
          </div>
        </div>
      </div></header>
      <LoginModal isOpen={isLoginModalOpen} onClose={closeLoginModal}/>
    </>;
}
