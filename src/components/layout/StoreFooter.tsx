'use client';

import { useSettings } from '@/context/SettingsContext';
import styles from './StoreFooter.module.css';
export function StoreFooter() {
    const { settings } = useSettings();
    return <footer className={styles.footer}>
        <div className={`ather-container ${styles.inner}`}>
            <div className={styles.legal}>
                <p>© {new Date().getUTCFullYear()} {settings.siteName}. All rights reserved.</p>
                <p>Not affiliated with Mojang or Microsoft.</p>
            </div>
        </div>
    </footer>;
}
