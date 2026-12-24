'use client';
import { SettingsProvider } from '@/context/SettingsContext';
import { ToastProvider } from '@/context/ToastContext';
import type { SiteSettings } from '@/lib/cms/config-schema';
import type { PageContent } from '@/lib/cms/page-schema';
import type { StoreContent } from '@/lib/cms/store-schema';
import type { AddonConfig } from '@/lib/cms/addon-schema';
export default function Providers({ children, settings, pages, store, addonConfig }: { children: React.ReactNode; settings: SiteSettings; pages:PageContent; store:StoreContent; addonConfig:AddonConfig }) {
    return <SettingsProvider settings={settings} pages={pages} store={store} addonConfig={addonConfig}><ToastProvider>{children}</ToastProvider></SettingsProvider>;
}
