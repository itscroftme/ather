'use client';

import { useEffect, useState } from 'react';
import { FaArrowRight } from 'react-icons/fa';
import { Button } from '@/components/ui/Button';
import { safeConfigHref } from '@/lib/config-links';
import { useSettings } from '@/context/SettingsContext';

export function AnnouncementBanner({ area = 'store' }: {area?: 'store' | 'website'}) {
    const {store:{announcement}}=useSettings();
    const { title, description, endsAt, button } = announcement;
    const enabled = area === 'website' ? announcement.websiteEnabled : announcement.enabled;
    const end = Date.parse(endsAt);
    const timed = Boolean(endsAt) && Number.isFinite(end);
    const [now, setNow] = useState<number | null>(null);

    useEffect(() => {
        if (!enabled || !timed)
            return;

        const tick = () => setNow(Date.now());

        tick();

        const timer = window.setInterval(tick, 1000);

        return () => window.clearInterval(timer);
    }, [enabled, timed, end]);

    if (!enabled || !title?.trim() || (Boolean(endsAt) && !timed) || (timed && now === null))
        return null;

    const expired = timed && now !== null && now >= end;

    if (expired)
        return null;

    const seconds = timed && now !== null
        ? Math.max(0, Math.ceil((end - now) / 1000))
        : 0;

    const parts = [
        Math.floor(seconds / 86400),
        Math.floor(seconds / 3600) % 24,
        Math.floor(seconds / 60) % 60,
        seconds % 60
    ];

    const href = button?.enabled ? safeConfigHref(button.href) : null;

    return (
        <section
            className="ather-announcement ather-panel ather-announcement-sale"
            aria-label={area === 'website' ? 'Website announcement' : 'Store announcement'}
        >
            

            <div className="ather-announcement-copy">
                <h2>{title}</h2>
                {description && <p>{description}</p>}
            </div>

            {timed && (
                <div
                    className="ather-countdown"
                    role="timer"
                    aria-label="Time remaining"
                >
                    {parts.map((part, i) => (
                        <div className="ather-countdown-unit" key={i}>
                            <span>{String(part).padStart(2, '0')}</span>
                            <small>{['Days', 'Hours', 'Mins', 'Secs'][i]}</small>
                        </div>
                    ))}
                </div>
            )}

            {button?.enabled && href && button.text?.trim() && (
                <Button size="sm" variant="secondary" href={href}>
                    {button.text}
                    <FaArrowRight aria-hidden="true"/>
                </Button>
            )}
        </section>
    );
}