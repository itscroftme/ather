import { isRecord } from './config-schema';
import { safeConfigHref } from '@/lib/config-links';
export type NewsArticle={slug:string;title:string;description:string;content:string;image:string;published:boolean;published_at:string};
export function validNewsSlug(v:unknown):v is string{return typeof v==='string'&&v.length<=100&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);}
export function parseNews(v:unknown):NewsArticle|null{
 if(!isRecord(v)||!validNewsSlug(v.slug)||typeof v.title!=='string'||!v.title.trim()||v.title.length>160||typeof v.description!=='string'||v.description.length>1000||typeof v.content!=='string'||v.content.length>30000||typeof v.image!=='string'||v.image.length>2048||(v.image&&!safeConfigHref(v.image))||typeof v.published!=='boolean'||typeof v.published_at!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.published_at)||!Number.isFinite(Date.parse(v.published_at))||new Date(v.published_at).toISOString().slice(0,10)!==v.published_at)return null;
 return {slug:v.slug,title:v.title,description:v.description,content:v.content,image:v.image,published:v.published,published_at:v.published_at};
}
