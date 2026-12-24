'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSettings } from '@/context/SettingsContext';
import { useToast } from '@/context/ToastContext';
import { safeConfigHref } from '@/lib/config-links';
import { FaDiscord, FaPlay } from 'react-icons/fa';

function HeroLogo({ src, name }: { src: string | null; name: string }) {
    const [failed, setFailed] = useState(false);
    return src && !failed
        ? <img src={src} alt={name} onError={() => setFailed(true)} className="ather-hero-logo"/>
        : <span className="ather-wordmark">{name}</span>;
}

export function StoreHero({ homeHref = '/' }: { homeHref?: string }) {
    const { settings } = useSettings();
    const { success, warning } = useToast();
    const discord = safeConfigHref(settings.discordUrl);
    const logo = safeConfigHref(settings.logo);
    const serverIp = (settings.serverIp ?? '').trim() || 'play.athermc.net';

    async function copyIP() {
        try {
            await navigator.clipboard.writeText(serverIp);
            success('Server IP copied!');
            return;
        } catch {
            // A fallback also supports browsers without the Clipboard API.
            const input = document.createElement('textarea');
            input.value = serverIp;
            input.setAttribute('readonly', '');
            input.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
            const previous = document.activeElement;
            document.body.appendChild(input);
            let copied = false;
            try {
                input.select();
                copied = document.execCommand('copy');
            } catch { /* clipboard unavailable */ }
            finally {
                input.remove();
                if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
            }
            if (copied) success('Server IP copied!');
            else {
                warning('Could not access your clipboard. Copy the server IP manually.');
                window.prompt('Copy server IP:', serverIp);
            }
        }
    }

    return (
        <section className="ather-hero" aria-label="Minecraft server and community">
            <div className="ather-container ather-hero-grid">
                <button
                    type="button"
                    onClick={copyIP}
                    className="ather-hero-action ather-hero-play"
                    aria-label={`Copy server IP: ${serverIp}`}
                >
                    <span className="ather-hero-round"><FaPlay aria-hidden="true"/></span>
                    <span className="ather-hero-action-copy">
                        <strong>PLAY NOW</strong>
                        <small>{serverIp}</small>
                    </span>
                </button>
                <Link href={homeHref} className="ather-hero-brand" aria-label={`${settings.siteName} home`}>
                    <HeroLogo key={logo} src={logo} name={settings.siteName}/>
                </Link>
                {discord ? (
                    <a href={discord} target="_blank" rel="noopener noreferrer" className="ather-hero-action ather-hero-discord">
                        <span className="ather-hero-round"><FaDiscord aria-hidden="true"/></span>
                        <span className="ather-hero-action-copy"><strong>DISCORD</strong><small>Join our Discord</small></span>
                    </a>
                ) : (
                    <div className="ather-hero-action ather-hero-discord ather-hero-unavailable">
                        <span className="ather-hero-round"><FaDiscord aria-hidden="true"/></span>
                        <span className="ather-hero-action-copy"><strong>DISCORD</strong><small>Invite not set</small></span>
                    </div>
                )}
            </div>
        </section>
    );
}
