import { NextResponse } from 'next/server';
import { allowedAdminOrigin } from '@/lib/cms/env';
import { createCmsServerClient, getAdminAccess } from '@/lib/cms/server';
import { readConfigRows, configFromRows } from '@/lib/cms/published-config';
import { isRecord, pickEditable } from '@/lib/cms/config-schema';
import { DRAFT_KEYS, validateWorkspaceDraft, type DraftKey } from '@/lib/cms/workspace-draft';
import {addonInstalled} from '@/lib/cms/addon-installation';
import { ADDON_KEYS } from '@/lib/cms/addon-schema';
import { PAGE_KEYS } from '@/lib/cms/page-schema';

function reply(body: object, status = 200) {
    return NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
}

export async function PUT(request: Request) {
    if (!allowedAdminOrigin(request)) return reply({message:'Request not allowed.'},403);
    const client = await createCmsServerClient();
    if (!client) return reply({message:'CMS database is not configured.'},503);
    const access = await getAdminAccess(client);
    if (access.status !== 'authorized')
        return reply({message:'Administrator access required.'},access.status === 'signed-out' ? 401 : access.status === 'database-error' ? 503 : 403);
    if (access.readOnly) return reply({message:'Saving is disabled in the public demo.'},403);
    if (Number(request.headers.get('content-length') || 0) > 2_097_152) return reply({message:'Settings request is too large.'},413);
    let input: unknown;
    try {
        const body = await request.text();
        if (body.length > 2_097_152) return reply({message:'Settings request is too large.'},413);
        input = JSON.parse(body);
    } catch { return reply({message:'Invalid settings request.'},400); }
    if(!isRecord(input)||!Array.isArray(input.changed)||input.changed.length===0||
        input.changed.some(key=>typeof key!=='string'||!DRAFT_KEYS.includes(key as DraftKey)))
        return reply({message:'Invalid settings selection.'},400);
    const changed=new Set<DraftKey>(input.changed as DraftKey[]);
    if(ADDON_KEYS.some(key=>changed.has(key))&&(!isRecord(input.draft)||!isRecord(input.draft.addonConfig)))return reply({message:'Missing addon settings.'},400);
    const validated=validateWorkspaceDraft(input.draft);
    if(!validated.ok)return reply({message:validated.error},400);
    const rows=await readConfigRows(client);
    if(!rows)return reply({message:'Unable to read existing settings. No changes were saved.'},503);
    const {draft}=validated;
    for(const key of ['staff','faq','news','ranksTable'] as const){
        if(changed.has(key)&&!addonInstalled(key))return reply({message:'This addon is not installed.'},409);
    }
    // Save only changed sections in one atomic bulk upsert. Preserve unrelated JSON fields
    // and untouched rows, including storefront and future addon configuration.
    const next={...rows,pages:{...rows.pages},addons:{...rows.addons}};
    const writes:{key:string;value:Record<string,unknown>}[]=[];
    if(changed.has('settings')||changed.has('store')) {
        next.settings={...rows.settings,...(changed.has('settings')?draft.settings:{}),...(changed.has('store')?draft.store.options:{})};
        writes.push({key:'settings',value:next.settings});
    }
    for(const key of ['announcement','gifting'] as const)if(changed.has(key)) {
        const raw=rows[key];
        const value={...(isRecord(raw)?raw:{}),...draft.store[key]};
        next[key]=value;
        writes.push({key,value});
    }
    if(changed.has('theme')) {
        next.theme={...rows.theme,colors:{...(isRecord(rows.theme.colors)?rows.theme.colors:{}),...draft.colors}};
        writes.push({key:'theme',value:next.theme});
    }
    for(const key of PAGE_KEYS)if(changed.has(key)) {
        const raw=rows.pages[key];
        const value={...(isRecord(raw)?raw:{}),...draft.pages[key]};
        next.pages[key]=value;
        writes.push({key,value});
    }
    for(const key of ADDON_KEYS)if(changed.has(key)){
        const raw=rows.addons[key];
        const value=key==='addons'
            ? {...(isRecord(raw)?raw:{}),...Object.fromEntries((['staff','faq','news','ranksTable'] as const).filter(id=>addonInstalled(id)).map(id=>[id,draft.addonConfig.addons[id]]))}
            : {...(isRecord(raw)?raw:{}),...draft.addonConfig[key]};
        next.addons[key]=value;writes.push({key,value});
    }
    const {error}=await client.from('ather_settings').upsert(writes,{onConflict:'key'});
    if(error)return reply({message:'Unable to save settings. Please try again.'},503);
    const published=configFromRows(next);
    return reply({message:'Settings saved.',draft:{settings:pickEditable(published.settings),colors:published.colors,pages:published.pages,store:published.store,addonConfig:published.addonConfig}});
}
