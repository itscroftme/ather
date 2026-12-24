'use client';
import { createContext, useCallback, useContext, useEffect, useState, ReactNode, } from 'react';
import { isCmsPreview } from '@/lib/cms/preview';
import type { MinecraftEdition } from '@/lib/minecraft/identity';
interface PlayerIdentity {
    username: string;
    usernameId: string | null;
    edition: MinecraftEdition;
}
interface AuthContextType {
    player: PlayerIdentity | null;
    username: string | null;
    usernameId: string | null;
    edition: MinecraftEdition | null;
    isLoggedIn: boolean;
    isAuthLoading: boolean;
    isLoginModalOpen: boolean;
    login: (username: string, edition: MinecraftEdition) => Promise<void>;
    refreshAuth: () => Promise<void>;
    setUsernameId: (usernameId: string | null) => void;
    logout: () => Promise<void>;
    openLoginModal: () => void;
    closeLoginModal: () => void;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);
function normalizeEdition(value: unknown): MinecraftEdition | null {
    return value === 'java' || value === 'bedrock' ? value : null;
}
export function AuthProvider({ children }: {
    children: ReactNode;
}) {
    const [player, setPlayer] = useState<PlayerIdentity | null>(null);
    const [isAuthLoading, setIsAuthLoading] = useState(true);
    const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
    const refreshAuth = useCallback(async () => {
        if (isCmsPreview()) { setPlayer(null); setIsAuthLoading(false); return; }
        setIsAuthLoading(true);
        try {
            localStorage.removeItem('mc_player');
            const response = await fetch('/api/tebex/basket/auth', {
                method: 'GET',
                cache: 'no-store',
                credentials: 'same-origin',
            });
            const data = await response.json();
            if (!response.ok || !data?.success || data?.authenticated !== true || !data?.player) {
                setPlayer(null);
                return;
            }
            const username = typeof data.player.username === 'string'
                ? data.player.username.trim()
                : '';
            const edition = normalizeEdition(data.player.edition);
            if (!username || !edition) {
                setPlayer(null);
                return;
            }
            setPlayer({
                username,
                usernameId: data.player.usernameId != null
                    ? String(data.player.usernameId)
                    : null,
                edition,
            });
        }
        catch {
            setPlayer(null);
        }
        finally {
            setIsAuthLoading(false);
        }
    }, []);
    useEffect(() => {
        void refreshAuth();
    }, [refreshAuth]);
    const login = async (username: string, edition: MinecraftEdition) => {
        if (isCmsPreview()) throw new Error('Account sign-in is disabled in the CMS preview.');
        const response = await fetch('/api/tebex/basket/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({
                username: username.trim(),
                platform: edition,
            }),
        });
        const data = await response.json();
        if (!response.ok || !data?.success || data?.authenticated !== true || !data?.player) {
            throw new Error(data?.error || 'Failed to log in with Minecraft account');
        }
        const resolvedUsername = typeof data.player.username === 'string'
            ? data.player.username.trim()
            : '';
        const resolvedEdition = normalizeEdition(data.player.edition) ?? edition;
        if (!resolvedUsername) {
            throw new Error('Tebex did not return a Minecraft account name');
        }
        setPlayer({
            username: resolvedUsername,
            usernameId: data.player.usernameId != null
                ? String(data.player.usernameId)
                : null,
            edition: resolvedEdition,
        });
        setIsLoginModalOpen(false);
    };
    const setUsernameId = (usernameId: string | null) => {
        setPlayer(current => current ? { ...current, usernameId } : current);
    };
    const logout = async () => {
        if (isCmsPreview()) return;
        setPlayer(null);
        setIsLoginModalOpen(false);
        localStorage.removeItem('mc_player');
        try {
            await fetch('/api/tebex/basket/session', {
                method: 'DELETE',
                credentials: 'same-origin',
            });
        }
        catch {
        }
    };
    return (<AuthContext.Provider value={{
            player,
            username: player?.username ?? null,
            usernameId: player?.usernameId ?? null,
            edition: player?.edition ?? null,
            isLoggedIn: !!player,
            isAuthLoading,
            isLoginModalOpen,
            login,
            refreshAuth,
            setUsernameId,
            logout,
            openLoginModal: () => setIsLoginModalOpen(true),
            closeLoginModal: () => setIsLoginModalOpen(false),
        }}>
      {children}
    </AuthContext.Provider>);
}
export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
