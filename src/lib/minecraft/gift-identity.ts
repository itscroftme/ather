import type { MinecraftEdition } from './identity';
export function validateGiftUsername(username: string, edition: MinecraftEdition): string | null {
    const value = username.trim();
    if (!value || value.length > 64 || /\p{C}/u.test(value))
        return 'Enter a valid recipient username.';
    if (edition === 'java' && !/^[A-Za-z0-9_]{1,16}$/.test(value))
        return 'Java usernames can only contain letters, numbers and underscores (up to 16 characters). Check the edition and exact name.';
    return null;
}
