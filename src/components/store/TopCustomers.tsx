'use client';
import { useEffect, useState } from 'react';
import { FaCrown } from 'react-icons/fa';
import { MinecraftPlayerImage } from '@/components/shared/MinecraftPlayerImage';
import type { MinecraftEdition } from '@/lib/minecraft/identity';
import styles from './CommunityModules.module.css';
type Customer = {
    username: string;
    username_id: string;
    avatar_username: string;
    edition: MinecraftEdition;
    avatar_url?: string;
};
export function TopCustomers() {
    const [customer, setCustomer] = useState<Customer | null>(null);
    useEffect(() => {
        const c = new AbortController();
        fetch('/api/tebex/store', { signal: c.signal })
            .then(r => r.json())
            .then(d => {
            if (!c.signal.aborted && d.success)
                setCustomer(d.data?.topCustomer ?? null);
        })
            .catch(() => { });
        return () => c.abort();
    }, []);
    if (!customer)
        return null;
    return (<section className={`ather-panel ${styles.top}`}>
      <h2 className={styles.moduleTitle}>
        <FaCrown className="text-brand shrink-0" aria-hidden="true"/>
        Top customer
      </h2>
      <div className={styles.topProfile}>
        <MinecraftPlayerImage username={customer.avatar_username || customer.username} usernameId={customer.username_id} edition={customer.edition} renderType="BUST" size={192} className={styles.topAvatar} alt=""/>
        <div className={styles.topIdentity}>
          <p className={styles.topName}>{customer.username}</p>
        </div>
      </div>
    </section>);
}
