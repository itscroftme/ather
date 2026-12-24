'use client';

import { useState, type FormEvent } from 'react';
import styles from './admin.module.css';

export function LoginForm({ demo }: { demo?: { email: string; password: string } }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;
        const values = new FormData(event.currentTarget);
        setBusy(true); setError('');
        try {
            const response = await fetch('/api/admin/login', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: values.get('email'), password: values.get('password') }),
            });
            const result = await response.json();
            if (!response.ok) { setError(result.message || 'Unable to sign in.'); return; }
            window.location.replace('/admin');
        } catch { setError('Unable to connect. Please try again.'); }
        finally { setBusy(false); }
    }
    return <form onSubmit={submit} className={styles.form}>
        <label>Email address<input type="email" name="email" defaultValue={demo?.email} autoComplete="username" placeholder="you@example.com" required maxLength={254}/></label>
        <label>Password<input type="password" name="password" defaultValue={demo?.password} autoComplete="current-password" placeholder="Enter your password" required maxLength={1024}/></label>
        {error && <div role="alert" className={styles.error}>{error}</div>}
        <button className={styles.primary} type="submit" disabled={busy} aria-label="Sign in" aria-busy={busy}>
            {busy ? <span className={styles.spinner}/> : 'Sign in'}
        </button>
    </form>;
}

export function LogoutButton() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    async function logout() {
        setBusy(true); setError('');
        try {
            const response = await fetch('/api/admin/logout', { method: 'POST' });
            if (!response.ok) { setError('Unable to sign out. Please try again.'); return; }
            window.location.replace('/admin');
        } catch { setError('Unable to connect. Please try again.'); }
        finally { setBusy(false); }
    }
    return <div>
        <button className={styles.secondary} onClick={logout} disabled={busy} aria-busy={busy} aria-label="Sign out">{busy ? <span className={styles.spinner}/> : 'Sign out'}</button>
        {error && <p role="alert" className={styles.error}>{error}</p>}
    </div>;
}
