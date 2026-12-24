export type MinecraftMode = 'java' | 'bedrock' | 'geyser';
export type MinecraftEdition = 'java' | 'bedrock';
export interface StorePlayerIdentity {
    username: string;
    usernameId: string | null;
    edition: MinecraftEdition;
}
export function normalizeMinecraftMode(value: unknown): MinecraftMode {
    if (value === 'bedrock' || value === 'geyser')
        return value;
    return 'java';
}
export function getAllowedEditions(mode: unknown): MinecraftEdition[] {
    const normalizedMode = normalizeMinecraftMode(mode);
    if (normalizedMode === 'java')
        return ['java'];
    if (normalizedMode === 'bedrock')
        return ['bedrock'];
    return ['java', 'bedrock'];
}
export function getDefaultEdition(mode: unknown): MinecraftEdition {
    return normalizeMinecraftMode(mode) === 'bedrock' ? 'bedrock' : 'java';
}
export function normalizeRequestedEdition(value: unknown, mode: unknown): MinecraftEdition {
    if (value === 'java' || value === 'bedrock')
        return value;
    return getDefaultEdition(mode);
}
export function isEditionAllowed(mode: unknown, edition: MinecraftEdition): boolean {
    return getAllowedEditions(mode).includes(edition);
}
export function getGeyserTebexUsername(username: string, prefix: string): string {
    const cleanUsername = username.trim();
    if (!prefix || cleanUsername.startsWith(prefix)) {
        return cleanUsername;
    }
    return `${prefix}${cleanUsername}`;
}
export function getGeyserDisplayUsername(username: string, prefix: string): string {
    const cleanUsername = username.trim();
    if (prefix && cleanUsername.startsWith(prefix)) {
        return cleanUsername.slice(prefix.length);
    }
    return cleanUsername;
}
export function inferStorePlayerEdition(mode: unknown, username: unknown, usernameId: unknown, geyserPrefix: string): MinecraftEdition {
    const normalizedMode = normalizeMinecraftMode(mode);
    if (normalizedMode === 'bedrock')
        return 'bedrock';
    if (normalizedMode === 'java')
        return 'java';
    const name = typeof username === 'string' ? username.trim() : '';
    const id = usernameId == null ? '' : String(usernameId).trim();
    if (geyserPrefix && name.startsWith(geyserPrefix)) {
        return 'bedrock';
    }
    if (/^\d{10,20}$/.test(id)) {
        return 'bedrock';
    }
    return 'java';
}
