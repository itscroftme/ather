import type { MinecraftEdition } from '@/lib/minecraft/identity';
export type MinecraftRenderType = 'FACE' | 'HEAD' | 'BUST' | 'FULL';
export interface MinecraftRenderOptions {
    username: string;
    usernameId?: string | null;
    edition: MinecraftEdition;
    type?: MinecraftRenderType;
    size?: number;
}
const MC_API_BASE_URL = 'https://mc-api.io';
function clampSize(size: number): number {
    if (!Number.isFinite(size))
        return 128;
    return Math.min(1024, Math.max(8, Math.round(size)));
}
export function getMinecraftRenderUrl({ username, usernameId, edition, type = 'FACE', size = 128, }: MinecraftRenderOptions): string {
    const normalizedType = type.toUpperCase() as MinecraftRenderType;
    const normalizedSize = clampSize(size);
    const id = usernameId?.trim();
    if (id) {
        return `${MC_API_BASE_URL}/render/${normalizedType}/${encodeURIComponent(id)}?size=${normalizedSize}`;
    }
    return `${MC_API_BASE_URL}/render/${normalizedType}/${encodeURIComponent(username.trim())}/${edition.toUpperCase()}?size=${normalizedSize}`;
}
