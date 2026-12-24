import 'server-only';
import { cache } from 'react';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import { createCmsPublicClient } from './server';
import { defaultSettings, defaultColors } from './config-defaults';
import { defaultStore } from './store-defaults';
import { normalizeStoreContent, type StoreContent } from './store-schema';
import { defaultPages } from './page-defaults';
import { PAGE_KEYS, normalizePageContent, type PageContent } from './page-schema';
import { isRecord, normalizeSettings, normalizeColors, validAuthenticationSettings, type SiteSettings, type ThemeColors } from './config-schema';

import { ADDON_KEYS, defaultAddonConfig, normalizeAddonConfig, type AddonConfig } from './addon-schema';
export type PublishedConfig = {
    settings: SiteSettings; colors: ThemeColors; pages: PageContent; store:StoreContent; addonConfig:AddonConfig; source: 'bundled' | 'database' | 'fallback'; authenticationReady: boolean;
};

/** One read for the configuration rows. Public configuration is fetched without a session. */
export async function readConfigRows(client: NonNullable<ReturnType<typeof createCmsPublicClient>>) {
    const { data, error } = await client.from('ather_settings').select('key,value').in('key',['settings','theme',...PAGE_KEYS,'announcement','gifting',...ADDON_KEYS]);
    if (error || !Array.isArray(data)) return null;
    const settings = data.find(row => row.key === 'settings')?.value;
    const theme = data.find(row => row.key === 'theme')?.value;
    if (!isRecord(settings) || !isRecord(theme) || !isRecord(theme.colors)) return null;
    const pages = Object.fromEntries(PAGE_KEYS.map(key=>[key,data.find(row=>row.key===key)?.value]));
    return { settings, theme, pages, addons:Object.fromEntries(ADDON_KEYS.map(key=>[key,data.find(row=>row.key===key)?.value])), announcement:data.find(row=>row.key==='announcement')?.value, gifting:data.find(row=>row.key==='gifting')?.value };
}
export function configFromRows(rows: NonNullable<Awaited<ReturnType<typeof readConfigRows>>>): PublishedConfig {
    const settings=normalizeSettings(rows.settings,defaultSettings);
    const pages=normalizePageContent(rows.pages,{...defaultPages,navigation:{...defaultPages.navigation,rules:settings.showRulesLink,vote:settings.showVoteLink}});
    return {
        settings, pages, addonConfig:normalizeAddonConfig(rows.addons,pages.navigation.staff), store:normalizeStoreContent(rows.settings,rows.announcement,rows.gifting,defaultStore),
        colors: normalizeColors(rows.theme.colors,defaultColors),
        source: 'database',
        authenticationReady: validAuthenticationSettings(rows.settings),
    };
}

function bundledPages():PageContent {
    try {const staff=JSON.parse(readFileSync(path.join(process.cwd(),'src/generated/installed-addons/staff/config.json'),'utf8'));
        return normalizePageContent({staff},defaultPages);
    } catch {return defaultPages;}
}
function bundledAddonConfig():AddonConfig {
    try {return normalizeAddonConfig({faq:JSON.parse(readFileSync(path.join(process.cwd(),'src/generated/installed-addons/faq/config.json'),'utf8'))});}
    catch{return defaultAddonConfig;}
}
/** Request deduplication for root layout and metadata; never a cross-request cache. */
export const getPublishedConfig = cache(async (): Promise<PublishedConfig> => {
    const client = createCmsPublicClient();
    if (!client) {
        const configured = !!(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim());
        return { settings: defaultSettings, colors: defaultColors, pages:bundledPages(), store:defaultStore, addonConfig:bundledAddonConfig(), source: configured ? 'fallback' : 'bundled', authenticationReady: !configured };
    }
    try {
        const rows = await readConfigRows(client);
        if (rows) return configFromRows(rows);
    } catch { /* Keep the website available if the optional database is offline. */ }
    return { settings: defaultSettings, colors: defaultColors, pages:defaultPages, store:defaultStore, addonConfig:defaultAddonConfig, source: 'fallback', authenticationReady: false };
});
