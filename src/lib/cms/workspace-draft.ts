import { isRecord, sameDraft, validateConfigDraft, type ConfigDraft } from './config-schema';
import { PAGE_KEYS, validatePageContent, type PageContent } from './page-schema';
import { STORE_KEYS, validateStoreContent, type StoreContent } from './store-schema';
import { ADDON_KEYS, defaultAddonConfig, validAddonConfig, type AddonConfig } from './addon-schema';
export type WorkspaceDraft=ConfigDraft&{pages:PageContent;store:StoreContent;addonConfig:AddonConfig};
export const DRAFT_KEYS=['settings','theme',...PAGE_KEYS,...STORE_KEYS,...ADDON_KEYS] as const;
export type DraftKey=typeof DRAFT_KEYS[number];
export function validateWorkspaceDraft(value:unknown):{ok:true;draft:WorkspaceDraft}|{ok:false;error:string} {
    const base=validateConfigDraft(value);
    if(!base.ok)return base;
    const pages=validatePageContent(isRecord(value)?value.pages:null);
    if(!pages.ok)return pages;
    const store=validateStoreContent(isRecord(value)?value.store:null);
    const addonConfig=isRecord(value)?value.addonConfig??defaultAddonConfig:defaultAddonConfig;
    if(!validAddonConfig(addonConfig))return {ok:false,error:'Check your addon settings.'};
    return store.ok?{ok:true,draft:{...base.draft,pages:pages.pages,store:store.store,addonConfig}}:store;
}
export function dirtyKeys(saved:WorkspaceDraft,draft:WorkspaceDraft):DraftKey[] {
    const keys:DraftKey[]=[];
    if(!sameDraft(saved,{...saved,settings:draft.settings}))keys.push('settings');
    if(!sameDraft(saved,{...saved,colors:draft.colors}))keys.push('theme');
    for(const key of PAGE_KEYS)if(JSON.stringify(saved.pages[key])!==JSON.stringify(draft.pages[key]))keys.push(key);
    if(JSON.stringify(saved.store.options)!==JSON.stringify(draft.store.options))keys.push('store');
    if(JSON.stringify(saved.store.announcement)!==JSON.stringify(draft.store.announcement))keys.push('announcement');
    if(JSON.stringify(saved.store.gifting)!==JSON.stringify(draft.store.gifting))keys.push('gifting');
    for(const key of ADDON_KEYS)if(JSON.stringify((saved.addonConfig??defaultAddonConfig)[key])!==JSON.stringify((draft.addonConfig??defaultAddonConfig)[key]))keys.push(key);
    return keys;
}
