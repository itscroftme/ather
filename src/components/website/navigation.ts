import type { NavigationContent } from '@/lib/cms/page-schema';
import type { SiteSettings } from '@/lib/cms/config-schema';
import { safeConfigHref } from '@/lib/config-links';
import { addonLinks } from '@/generated/addons';
import { defaultAddonConfig,type AddonConfig } from '@/lib/cms/addon-schema';
export function getWebsiteLinks(settings: SiteSettings, navigation:NavigationContent, addonConfig:AddonConfig=defaultAddonConfig) {
    const support = safeConfigHref(settings.supportUrl);
    return [
    { href: '/', label: navigation.homeLabel, id: 'home' },
    ...(navigation.rules ? [{ href: '/rules', label: navigation.rulesLabel, id: 'rules' }] : []),
    ...(navigation.vote ? [{ href: '/vote', label: navigation.voteLabel, id: 'vote' }] : []),
    ...addonLinks.filter(link=>link.id==='staff'&&addonConfig.addons.staff).map(link=>({...link,label:navigation.staffLabel})),
    ...['news', 'faq'].flatMap(id => addonLinks.filter(link => link.id === id && addonConfig.addons[id as 'news'|'faq'])),
    ...addonLinks.filter(link => !['staff','news','faq'].includes(link.id)),
    ...(support ? [{ href: support, label: 'Support', id: 'support' }] : []),
    { href: '/store', label: 'Store', id: 'store' },
];
}
