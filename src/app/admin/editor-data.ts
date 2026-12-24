import type { SiteSettings, ThemeColors } from '@/lib/cms/config-schema';
export type { ThemeColors } from '@/lib/cms/config-schema';
import type { PageContent } from '@/lib/cms/page-schema';
import type { StoreContent } from '@/lib/cms/store-schema';
import { installedAddonIds, addonLinks } from '@/generated/addons';

import type { AddonConfig } from '@/lib/cms/addon-schema';
export const sections = [
    { id: 'general', label: 'General', description: 'Website identity and server configuration.' },
    { id: 'appearance', label: 'Appearance', description: 'Color palettes and theme colors.' },
    { id: 'layout', label: 'Layout', description: 'Branding, hero and website navigation.' },
    { id: 'pages', label: 'Pages', description: 'Manage your community pages.' },
    { id: 'store', label: 'Store', description: 'Featured packages, category icons and store addons.' },
    { id: 'widgets', label: 'Widgets', description: 'Store community widgets and supporter displays.' },
    { id: 'announcements', label: 'Announcements', description: 'Choose where to show an announcement.' },
    { id: 'checkout', label: 'Checkout', description: 'Player sign-in, gifting and cart options.' },
    { id: 'addons', label: 'Addons', description: 'Extensions available for your website.' },
] as const;
export type StoreView='packages'|'categories'|'ranksTable';
export type Section = typeof sections[number]['id'];


export function editorSnapshot(settings: SiteSettings, colors: ThemeColors, content:PageContent, store:StoreContent, addonConfig:AddonConfig) {
    const pages = [
        { path: '/', label: 'Home' },
        { path: '/rules', label: 'Rules' },
        { path: '/vote', label: 'Vote' },
        ...addonLinks.filter(link => ['staff', 'news', 'faq'].includes(link.id))
            .map(link => ({ path: link.href, label: link.label })),
        { path: '/store', label: 'Store' },
    ];
    return {
        pages,
        settings,
        colors,
        content,
        store,
        addons: installedAddonIds,
        addonConfig,
    };
}

export type EditorSnapshot = ReturnType<typeof editorSnapshot>;
