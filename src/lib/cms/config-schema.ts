/** Shared validation for the editor, its private iframe preview, and published data. */
export type MinecraftMode = 'java' | 'bedrock' | 'geyser';
export type HeroPosition = 'center' | 'top' | 'bottom';
export const COLOR_KEYS = ['primary','primaryDepth','background','surface','productCard','border','heading','text','muted'] as const;
export type ThemeColors = Record<typeof COLOR_KEYS[number], string>;
export type EditableSettings = {
    siteName: string; siteDescription: string; favicon: string; serverIp: string;
    discordUrl: string; supportUrl: string; minecraftMode: MinecraftMode; geyserPrefix: string;
    logo: string; storeHeroBackground: string; heroImagePosition: HeroPosition; heroImageOpacity: number;
};
export type SiteSettings = EditableSettings & {
    showVoteLink: boolean; showRulesLink: boolean; showTopCustomers: boolean;
    showRecentPayments: boolean; showCommunityGoal: boolean;
    featuredPackageIds: number[]; categoryIcons: Record<string, string>;
};
export type ConfigDraft = { settings: EditableSettings; colors: ThemeColors };
export const EDITABLE_KEYS = ['siteName','siteDescription','favicon','serverIp','discordUrl','supportUrl','minecraftMode','geyserPrefix','logo','storeHeroBackground','heroImagePosition','heroImageOpacity'] as const;
export const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);
export const isHexColor = (value: unknown): value is string => typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value);

function safeText(value: unknown, max: number, required = false, multiline = false): value is string {
    return typeof value === 'string' && value.length <= max && (!required || !!value.trim()) &&
        !(multiline ? /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/ : /[\p{C}]/u).test(value);
}
function safeUrl(value: unknown, relative = true) {
    if (!safeText(value, 2048)) return false;
    if (!value) return true;
    if (/[\\\x00-\x20\x7f]/.test(value)) return false;
    if (relative && value.startsWith('/') && !value.startsWith('//')) return true;
    try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password; }
    catch { return false; }
}
function validateField(key: keyof EditableSettings, value: unknown): boolean {
    switch (key) {
        case 'siteName': return safeText(value, 80, true);
        case 'siteDescription': return safeText(value, 1000, false, true);
        case 'serverIp': return safeText(value, 255, true) && !/[\s/\\?#@]/.test(value);
        case 'discordUrl': return safeUrl(value, false);
        case 'supportUrl': case 'favicon': case 'logo': case 'storeHeroBackground': return safeUrl(value);
        case 'minecraftMode': return value === 'java' || value === 'bedrock' || value === 'geyser';
        case 'geyserPrefix': return safeText(value, 16) && !/\s/.test(value);
        case 'heroImagePosition': return value === 'center' || value === 'top' || value === 'bottom';
        case 'heroImageOpacity': return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;
    }
}
const labels: Record<keyof EditableSettings, string> = {
    siteName:'Website name (1–80 characters)', siteDescription:'Website description (up to 1,000 characters)',
    favicon:'Favicon URL', serverIp:'Server address (hostname/IP, optional port)', discordUrl:'Discord URL (http/https)',
    supportUrl:'Support URL', minecraftMode:'Minecraft edition', geyserPrefix:'Geyser prefix (up to 16 non-space characters)',
    logo:'Logo URL', storeHeroBackground:'Hero background URL', heroImagePosition:'Hero background position',
    heroImageOpacity:'Hero opacity (0–100%)',
};
function normalizedField(key: keyof EditableSettings,value: unknown) {
    return typeof value === 'string' && key !== 'geyserPrefix' ? value.trim() : value;
}

export function pickEditable(settings: EditableSettings): EditableSettings {
    return Object.fromEntries(EDITABLE_KEYS.map(key => [key, settings[key]])) as EditableSettings;
}

export function validateConfigDraft(input: unknown): {ok:true;draft:ConfigDraft} | {ok:false;error:string} {
    if (!isRecord(input) || !isRecord(input.settings) || !isRecord(input.colors))
        return {ok:false,error:'Missing website settings or theme colors.'};
    const settings = input.settings;
    const colors = input.colors;
    const entries: [string,unknown][] = [];
    for (const key of EDITABLE_KEYS) {
        const value = normalizedField(key,settings[key]);
        if (!validateField(key,value)) return {ok:false,error:'Check ' + labels[key] + '.'};
        entries.push([key,value]);
    }
    for (const key of COLOR_KEYS) if (!isHexColor(colors[key])) return {ok:false,error:'Enter a six-digit hex color for ' + key + '.'};
    return {
        ok:true,
        draft: {
            settings: Object.fromEntries(entries) as EditableSettings,
            colors: Object.fromEntries(COLOR_KEYS.map(key => [key,(colors[key] as string).toUpperCase()])) as ThemeColors,
        },
    };
}

export function normalizeSettings(value: unknown, fallback: SiteSettings): SiteSettings {
    if (!isRecord(value)) return fallback;
    const out = { ...fallback };
    for (const key of EDITABLE_KEYS) {
        const normalized = normalizedField(key,value[key]);
        if (validateField(key,normalized)) Object.assign(out,{[key]:normalized});
    }
    for (const key of ['showVoteLink','showRulesLink','showTopCustomers','showRecentPayments','showCommunityGoal'] as const) {
        if (typeof value[key] === 'boolean') out[key] = value[key];
    }
    if (Array.isArray(value.featuredPackageIds)) out.featuredPackageIds = value.featuredPackageIds.filter((id): id is number => Number.isSafeInteger(id) && id > 0);
    if (isRecord(value.categoryIcons)) out.categoryIcons = Object.fromEntries(
        Object.entries(value.categoryIcons).filter((entry): entry is [string,string] => typeof entry[1] === 'string' && entry[1].length <= 2048)
    );
    return out;
}
export function normalizeColors(value: unknown, fallback: ThemeColors): ThemeColors {
    const colors = isRecord(value) ? value : {};
    return Object.fromEntries(COLOR_KEYS.map(key => [key,isHexColor(colors[key]) ? (colors[key] as string).toUpperCase() : fallback[key]])) as ThemeColors;
}
export function validAuthenticationSettings(value: unknown) {
    return isRecord(value) && validateField('minecraftMode',value.minecraftMode) && validateField('geyserPrefix',value.geyserPrefix);
}
export function sameDraft(a:ConfigDraft,b:ConfigDraft) {
    return EDITABLE_KEYS.every(key => a.settings[key] === b.settings[key]) && COLOR_KEYS.every(key => a.colors[key] === b.colors[key]);
}
