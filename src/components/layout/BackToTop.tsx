'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './BackToTop.module.css';
import { FaArrowUp } from 'react-icons/fa';
import { usePathname } from 'next/navigation';
import { useStoreUI } from '@/context/StoreUIContext';
export function StoreBackToTop() {
    const { isCartOpen } = useStoreUI();
    return <BackToTop hidden={isCartOpen}/>;
}
export function BackToTop({ hidden = false }: { hidden?: boolean }) {
    const pathname = usePathname();
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        function update() {
            const offset = Math.max(0, window.scrollY);
            const remaining = document.documentElement.scrollHeight - window.innerHeight - offset;
            setVisible(offset >= 400 || (offset >= 80 && remaining <= 100));
        }
        update();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
        observer?.observe(document.body);
        return () => {
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
            observer?.disconnect();
        };
    }, [pathname]);
    if (!visible || hidden)
        return null;
    return createPortal(<button type="button" className={`ather-button ather-button-primary ${styles.button}`} style={{ position: 'fixed', left: 'auto', right: 'max(18px, calc(env(safe-area-inset-right, 0px) + 12px))', bottom: 'max(22px, calc(env(safe-area-inset-bottom, 0px) + 16px))', width: 44, height: 44, zIndex: 40 }} aria-label="Back to top" title="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}>
      <FaArrowUp aria-hidden="true"/>
    </button>, document.body);
}
