'use client';
import { useEffect, useState, useRef } from 'react';
import { FaTimes, FaArrowRight } from 'react-icons/fa';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { getAllowedEditions, getDefaultEdition, type MinecraftEdition } from '@/lib/minecraft/identity';
import { StoreDialog } from '@/components/ui/StoreDialog';
import { Button } from '@/components/ui/Button';
export function LoginModal({ isOpen, onClose }: {
    isOpen: boolean;
    onClose: () => void;
}) {
    const { settings } = useSettings();
    const { login, isLoggedIn } = useAuth();
    const allowed = getAllowedEditions(settings.minecraftMode);
    const defaultEdition = getDefaultEdition(settings.minecraftMode);
    const [edition, setEdition] = useState<MinecraftEdition>(defaultEdition);
    const [username, setUsername] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const submitting = useRef(false);
    useEffect(() => { if (isOpen) {
        setEdition(defaultEdition);
        setUsername('');
        setError('');
    } }, [isOpen, defaultEdition]);
    async function submit() { if (submitting.current)
        return; const value = username.trim(); if (!value || value.length > 64 || /\p{C}/u.test(value)) {
        setError('Enter a valid Minecraft username (up to 64 characters).');
        return;
    } submitting.current = true; setBusy(true); setError(''); try {
        await login(value, edition);
        onClose();
    }
    catch (e) {
        setError(e instanceof Error ? e.message : 'Could not log in. Please try again.');
    }
    finally {
        submitting.current = false;
        setBusy(false);
    } }
    return <StoreDialog open={isOpen} onClose={onClose} busy={busy} label={isLoggedIn ? 'Switch player' : 'Select your player'} className="max-w-[540px] ather-login-dialog"><div className="relative p-5 sm:p-6"><button type="button" aria-label="Close login" onClick={onClose} disabled={busy} className="ather-icon-button absolute right-4 top-4"><FaTimes /></button><div className="flex items-center gap-3 pr-8 mb-5"><img src="/images/login-avatar.png" alt="" className="ather-avatar size-14 shrink-0 object-contain"/><div className="min-w-0"><h2 className="text-lg sm:text-xl">{isLoggedIn ? 'Switch player' : 'Select your player'}</h2><p className="mt-2 text-sm text-text-muted">Your purchases will be delivered to this player.</p></div></div><form onSubmit={e => { e.preventDefault(); void submit(); }} className="space-y-4">{allowed.length > 1 && <fieldset><legend className="text-sm font-bold mb-2">Minecraft edition</legend><div className="grid grid-cols-2 gap-3">{allowed.map(value => <button key={value} type="button" disabled={busy} aria-pressed={edition === value} onClick={() => { setEdition(value); setError(''); }} className={`ather-edition ${edition === value ? 'is-selected' : ''}`}>{value === 'java' ? 'Java Edition' : 'Bedrock Edition'}</button>)}</div></fieldset>}<div><label htmlFor="ather-player" className="block font-bold text-sm mb-2">{edition === 'bedrock' ? 'Xbox gamertag' : 'Minecraft username'}</label><input autoFocus id="ather-player" className="ather-field w-full" autoComplete="off" spellCheck={false} maxLength={64} disabled={busy} value={username} placeholder={edition === 'bedrock' ? 'Enter your gamertag' : 'Enter your username'} onChange={e => { setUsername(e.target.value); setError(''); }} aria-invalid={!!error} aria-describedby={error ? 'player-error' : undefined}/>{error && <p role="alert" id="player-error" className="text-sm text-red-400 mt-2">{error}</p>}</div><Button type="submit" loading={busy} loadingLabel="Connecting player account" disabled={!username.trim()} className="w-full mb-1">Continue<FaArrowRight /></Button></form></div></StoreDialog>;
}
