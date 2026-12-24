'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import { StoreHero } from './StoreHero';
import { useSettings } from '@/context/SettingsContext';
import { safeConfigHref } from '@/lib/config-links';

// Stable positions so that the server and client render identical markup.
const dots = Array.from({ length: 24 }, (_, i) => ({
    left: `${(i * 37 + 9) % 100}%`,
    top: `${(i * 23 + 11) % 89}%`,
    '--dot-size': `${2 + (i % 4)}px`,
    '--dot-duration': `${9 + (i * 3) % 9}s`,
    '--dot-delay': `-${(i * 7) % 17}s`,
    '--dot-drift': `${(i % 2 === 0 ? 1 : -1) * (12 + (i % 5) * 4)}px`,
} as CSSProperties));

export function Masthead({ children, homeHref = '/' }: { children: ReactNode; homeHref?: string }) {
    const { settings } = useSettings();
    const image = safeConfigHref(settings.storeHeroBackground);
    const [failedImage, setFailedImage] = useState<string | null>(null);
    const [loadedImage, setLoadedImage] = useState<string | null>(null);
    const hasImage = !!image && loadedImage === image && failedImage !== image;
    const position = ['center', 'top', 'bottom'].includes(settings.heroImagePosition) ? settings.heroImagePosition : 'center';
    const opacity = Number.isFinite(settings.heroImageOpacity) ? Math.max(0, Math.min(1, settings.heroImageOpacity)) : .85;

    return (
        <div className={`ather-masthead${hasImage && opacity > 0 ? " has-background" : ""}`}>
            {image && failedImage !== image && <img key={image} src={image} alt="" className="ather-masthead-image" onLoad={() => setLoadedImage(image)} onError={() => setFailedImage(image)} style={{ objectPosition: position, opacity: hasImage ? opacity : 0 }}/> }
            <div className="ather-hero-particles" aria-hidden="true">
                {dots.map((style, i) => <span key={i} style={style}/>)}
            </div>
            {children}
            <StoreHero homeHref={homeHref}/>
        </div>
    );
}
