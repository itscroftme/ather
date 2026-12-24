'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { defaultSettings } from '@/lib/cms/config-defaults';
import type { SiteSettings } from '@/lib/cms/config-schema';
import { defaultStore } from '@/lib/cms/store-defaults';
import type { StoreContent } from '@/lib/cms/store-schema';
import { defaultPages } from '@/lib/cms/page-defaults';
import type { PageContent } from '@/lib/cms/page-schema';
import { validateWorkspaceDraft, type WorkspaceDraft } from '@/lib/cms/workspace-draft';
import { isCmsPreview, CMS_PREVIEW_READY, CMS_PREVIEW_UPDATE } from '@/lib/cms/preview';
import { safeConfigHref } from '@/lib/config-links';
import { themeVariables } from '@/lib/theme-config';
import { themeColorScheme, heroThemeVariables, brandForeground } from '@/lib/theme-contrast';

import { defaultAddonConfig,type AddonConfig } from '@/lib/cms/addon-schema';
interface SettingsContextType { settings: SiteSettings; pages:PageContent; store:StoreContent; addonConfig:AddonConfig; isLoading: boolean }
const SettingsContext = createContext<SettingsContextType | undefined>(undefined);
export function SettingsProvider({ children, settings = defaultSettings, pages=defaultPages, store=defaultStore, addonConfig=defaultAddonConfig }: { children: ReactNode; settings?: SiteSettings; pages?: PageContent; store?:StoreContent; addonConfig?:AddonConfig }) {
    const [draft,setDraft] = useState<WorkspaceDraft | null>(null);
    useEffect(() => {
        if (!isCmsPreview()) return;
        function receive(event: MessageEvent) {
            if (event.source !== window.parent || event.origin !== window.location.origin || event.data?.type !== CMS_PREVIEW_UPDATE) return;
            const validated = validateWorkspaceDraft(event.data.draft);
            if (!validated.ok) return;
            setDraft(validated.draft);
            for (const key of Object.keys(themeVariables) as (keyof typeof themeVariables)[]) {
                document.documentElement.style.setProperty(themeVariables[key],validated.draft.colors[key]);
            }
            const scheme=themeColorScheme(validated.draft.colors.background);
            document.documentElement.style.colorScheme = scheme;
            for(const [key,value] of Object.entries(heroThemeVariables(validated.draft.colors.background))) {
                document.documentElement.style.setProperty(key,value);
            }
            document.documentElement.style.setProperty('--ather-account-ink',brandForeground(validated.draft.colors.primary));
            // Metadata is preview-local as well, never written to the server.
            document.title = validated.draft.settings.siteName + ' | Preview';
            const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
            if (icon) icon.href = safeConfigHref(validated.draft.settings.favicon) || '/ather-icon.svg';
            const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
            if (description) description.content = validated.draft.settings.siteDescription;
        }
        window.addEventListener('message',receive);
        window.parent.postMessage({type:CMS_PREVIEW_READY},window.location.origin);
        return () => window.removeEventListener('message',receive);
    },[]);
    return <SettingsContext.Provider value={{settings:draft ? {...settings,...draft.settings} : settings,pages:draft?.pages??pages,store:draft?.store??store,addonConfig:draft?.addonConfig??addonConfig,isLoading:false}}>{children}</SettingsContext.Provider>;
}
export function useSettings() {
    const context = useContext(SettingsContext);
    if (!context) throw new Error('useSettings must be used within a SettingsProvider');
    return context;
}
