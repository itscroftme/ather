'use client';
import { useState } from 'react';
import { FiLayout } from 'react-icons/fi';
import styles from './demo-widget.module.css';
export function DemoWidget() {
    const [open, setOpen] = useState(false);
    return <aside className={styles.widget} aria-label="Ather demo" onKeyDown={event => { if(event.key === 'Escape') setOpen(false); }}>
        {open ? <div className={styles.bar}>
            <button type="button" className={styles.message} onClick={() => setOpen(false)} aria-label="Collapse demo widget">Welcome to the Ather demo.</button>
            <a className={styles.action} href="/admin">Admin Demo Login</a>
        </div> : <button type="button" className={styles.toggle} onClick={() => setOpen(true)} aria-label="Open demo widget" aria-expanded={false}><FiLayout size={22}/></button>}
    </aside>;
}
