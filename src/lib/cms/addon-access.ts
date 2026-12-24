import 'server-only';
import { notFound } from 'next/navigation';
import {addonInstalled} from './addon-installation';
import { getPublishedConfig } from './published-config';
import { createCmsServerClient,getAdminAccess } from './server';
export async function previewAuthorized(params?:Promise<Record<string,string|string[]|undefined>>) {
 if((await params)?.atherPreview!=='1')return false;
 const client=await createCmsServerClient();
 return !!client&&(await getAdminAccess(client)).status==='authorized';
}
export async function requireAddon(id:'staff'|'faq'|'news',params?:Promise<Record<string,string|string[]|undefined>>) {
 if(!addonInstalled(id))notFound();
 if(!(await getPublishedConfig()).addonConfig.addons[id]&&!(await previewAuthorized(params)))notFound();
}
