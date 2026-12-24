'use client';
import { useEffect, useId, useState } from 'react';
import { FaUsers } from 'react-icons/fa';
import { MinecraftPlayerImage } from '@/components/shared/MinecraftPlayerImage';
import type { MinecraftEdition } from '@/lib/minecraft/identity';
import styles from './CommunityModules.module.css';
import {useSettings} from '@/context/SettingsContext';
type Payment = {
    id: number;
    username: string;
    username_id: string;
    avatar_username: string;
    edition: MinecraftEdition;
    avatar_url?: string;
    package_name?: string | null;
};
export function RecentPayments() {
    const tooltipId = useId();
    const {store:{options}}=useSettings();
    const [payments, setPayments] = useState<Payment[]>([]);
    useEffect(() => {
        const c = new AbortController();
        fetch('/api/tebex/store', { signal: c.signal })
            .then(r => r.json())
            .then(d => {
            if (!c.signal.aborted && d.success && Array.isArray(d.data?.recentPayments)) {
                setPayments(d.data.recentPayments.slice(0, 24));
            }
        })
            .catch(() => { });
        return () => c.abort();
    }, []);
    if (!payments.length)
        return null;
    return (<section className={`ather-panel ${styles.recent}`}>
      <h2 className={styles.moduleTitle}>
        <FaUsers className="text-brand shrink-0" aria-hidden="true"/>
        Recent payments
      </h2>
      <div className={styles.players}>
        {payments.slice(0,options.recentPaymentsLimit).map((p, i) => (<div key={`${p.id}-${i}`} className={styles.player} tabIndex={0} aria-label={p.username} aria-describedby={`${tooltipId}-${i}`}>
            <MinecraftPlayerImage username={p.avatar_username || p.username} usernameId={p.username_id} edition={p.edition} fallbackUrl={p.avatar_url} size={96} className={styles.playerAvatar} alt=""/>
            <span role="tooltip" id={`${tooltipId}-${i}`} className={styles.paymentTooltip}>
                <strong>{p.username}</strong>
                {p.package_name && <span>{p.package_name}</span>}
            </span>
          </div>))}
      </div>
    </section>);
}
