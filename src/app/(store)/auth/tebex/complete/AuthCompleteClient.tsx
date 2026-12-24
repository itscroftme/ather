'use client';
import { useEffect, useState } from 'react';
export default function TebexAuthCompletePage() {
    const [message, setMessage] = useState('Confirming your Minecraft account with Tebex...');
    useEffect(() => {
        let cancelled = false;
        void (async () => {
            try {
                const state = new URLSearchParams(window.location.search).get('state') || '';
                if (!state)
                    throw new Error('Missing authentication state.');
                const response = await fetch('/api/tebex/basket/auth', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'same-origin',
                    body: JSON.stringify({ state }),
                });
                const data = await response.json();
                if (!response.ok || !data?.success || data?.authenticated !== true) {
                    throw new Error(data?.error || 'Tebex authentication could not be confirmed.');
                }
                if (!cancelled) {
                    setMessage('Account authorized. Returning to the store...');
                    window.location.replace('/store');
                }
            }
            catch (error: any) {
                if (!cancelled) {
                    setMessage(error?.message || 'Authentication failed. Please return to the store and try again.');
                }
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);
    return (<main className="min-h-[70vh] flex items-center justify-center px-6">
      <div className="max-w-lg text-center">
        <h1 className="text-2xl font-bold text-text-heading mb-3">Minecraft Login</h1>
        <p className="text-text-muted">{message}</p>
      </div>
    </main>);
}
