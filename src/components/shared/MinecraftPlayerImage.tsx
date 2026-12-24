'use client';
import { useEffect, useMemo, useState } from 'react';
import type { MinecraftEdition } from '@/lib/minecraft/identity';
import { getMinecraftRenderUrl, type MinecraftRenderType, } from '@/lib/minecraft/player-appearance';
const DEFAULT_AVATAR = '/images/login-avatar.png';
interface MinecraftPlayerImageProps {
    username: string;
    usernameId?: string | null;
    edition: MinecraftEdition;
    renderType?: MinecraftRenderType;
    size?: number;
    alt?: string;
    className?: string;
    fallbackUrl?: string | null;
}
export function MinecraftPlayerImage({ username, usernameId, edition, renderType = 'FACE', size = 128, alt, className, fallbackUrl, }: MinecraftPlayerImageProps) {
    const sources = useMemo(() => {
        const primary = getMinecraftRenderUrl({
            username,
            usernameId,
            edition,
            type: renderType,
            size,
        });
        return [primary, fallbackUrl, DEFAULT_AVATAR]
            .filter((value): value is string => Boolean(value))
            .filter((value, index, array) => array.indexOf(value) === index);
    }, [edition, fallbackUrl, renderType, size, username, usernameId]);
    const [sourceIndex, setSourceIndex] = useState(0);
    useEffect(() => {
        setSourceIndex(0);
    }, [sources]);
    const src = sources[Math.min(sourceIndex, sources.length - 1)] || DEFAULT_AVATAR;
    return (<img src={src} alt={alt ?? username} className={`${className || ''}${renderType === 'FACE' || renderType === 'HEAD' ? ' ather-avatar' : ''}`} onError={() => {
            setSourceIndex(current => Math.min(current + 1, sources.length - 1));
        }}/>);
}
