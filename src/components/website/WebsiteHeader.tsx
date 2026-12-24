'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import type { IconType } from 'react-icons';
import {
    FaBars, FaTimes, FaShoppingBasket, FaHome, FaBalanceScale,
    FaVoteYea, FaUsers, FaNewspaper, FaQuestionCircle, FaLink,
} from 'react-icons/fa';
import { getWebsiteLinks } from './navigation';
import { useSettings } from '@/context/SettingsContext';

const navIcons: Record<string, IconType> = {
    home: FaHome,
    rules: FaBalanceScale,
    vote: FaVoteYea,
    staff: FaUsers,
    news: FaNewspaper,
    faq: FaQuestionCircle,
    store: FaShoppingBasket,
};

export function WebsiteHeader() {
    const path = usePathname();
    const { settings,pages,addonConfig } = useSettings();
    const websiteLinks = getWebsiteLinks(settings,pages.navigation,addonConfig);
    const [openPath, setOpenPath] = useState<string | null>(null);
    const open = openPath === path;
    const header = useRef<HTMLElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const outside = (e: PointerEvent) => {
            if (!header.current?.contains(e.target as Node)) setOpenPath(null);
        };
        const escape = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && open) {
                setOpenPath(null);
                trigger.current?.focus();
            }
        };
        document.addEventListener('pointerdown', outside);
        document.addEventListener('keydown', escape);
        return () => {
            document.removeEventListener('pointerdown', outside);
            document.removeEventListener('keydown', escape);
        };
    }, [open]);

    const active = (href: string) => href === '/' ? path === '/' : path === href || path.startsWith(href + '/');
    const renderLink = (link: (typeof websiteLinks)[number]) => {
        const Icon = navIcons[link.id] || FaLink;
        return (
            <Link
                key={link.href}
                href={link.href}
                target={/^https?:/i.test(link.href) ? "_blank" : undefined}
                rel={/^https?:/i.test(link.href) ? "noopener noreferrer" : undefined}
                className={`ather-nav-link ${link.id === 'store' ? 'ather-nav-store' : ''} ${active(link.href) ? 'is-current' : ''}`}
                aria-current={active(link.href) ? 'page' : undefined}
                onClick={() => setOpenPath(null)}
            >
                <Icon aria-hidden="true"/>
                <span>{link.label}</span>
            </Link>
        );
    };

    return (
        <header className="ather-header-wrap ather-website-header" ref={header}>
            <div className="ather-container">
                <nav className="ather-website-nav" aria-label="Website navigation">
                    {websiteLinks.map(renderLink)}
                </nav>
                <div className="ather-website-mobile-controls">
                    <button
                        ref={trigger}
                        type="button"
                        className="ather-button ather-button-secondary ather-website-menu-toggle"
                        aria-label="Toggle navigation"
                        aria-expanded={open}
                        aria-controls={open ? 'ather-website-menu' : undefined}
                        onClick={() => setOpenPath(open ? null : path)}
                    >
                        {open ? <FaTimes aria-hidden="true"/> : <FaBars aria-hidden="true"/>}
                        <span>Menu</span>
                    </button>
                    {websiteLinks.filter(link => link.id === 'store').map(renderLink)}
                </div>
                {open && (
                    <nav id="ather-website-menu" className="ather-website-mobile-menu" aria-label="Mobile navigation">
                        {websiteLinks.filter(link => link.id !== 'store').map(renderLink)}
                    </nav>
                )}
            </div>
        </header>
    );
}
