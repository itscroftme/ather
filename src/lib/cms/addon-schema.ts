import faqDefaults from '../../data/faq-default.json';
import { isRecord } from './config-schema';
import {validRankCategory,type RankCategory} from './rank-schema';
export type {RankCategory} from './rank-schema';
export const ADDON_KEYS=['addons','faq','news','ranksTable'] as const;
export type AddonKey=typeof ADDON_KEYS[number];
export type AddonId='staff'|'faq'|'news'|'ranksTable';
export type FAQ={title:string;description:string;groups:{title:string;questions:{question:string;answer:string}[]}[]};
export type AddonConfig={addons:Record<AddonId,boolean>;faq:FAQ;news:{title:string;description:string};ranksTable:{categories:Record<string,RankCategory>}};
export const defaultAddonConfig:AddonConfig={addons:{staff:true,faq:true,news:true,ranksTable:false},faq:faqDefaults,news:{title:'Server news',description:'Announcements and updates from our community.'},ranksTable:{categories:{}}};
const str=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length<=max;
const id=(v:unknown)=>typeof v==='string'&&/^[1-9]\d{0,14}$/.test(v);
export function validAddonConfig(v:unknown):v is AddonConfig {
 if(!isRecord(v)||!isRecord(v.addons)||!(['staff','faq','news','ranksTable'] as const).every(k=>typeof (v.addons as Record<string,unknown>)[k]==='boolean'))return false;
 const f=v.faq,n=v.news,r=v.ranksTable;
 if(!isRecord(f)||!str(f.title,100)||!str(f.description,2000)||!Array.isArray(f.groups)||f.groups.length>20||!f.groups.every(g=>isRecord(g)&&str(g.title,100)&&Array.isArray(g.questions)&&g.questions.length<=30&&g.questions.every(q=>isRecord(q)&&str(q.question,200)&&str(q.answer,4000))))return false;
 if(!isRecord(n)||!str(n.title,100)||!str(n.description,2000)||!isRecord(r)||!isRecord(r.categories)||Object.keys(r.categories).length>20)return false;
 return Object.entries(r.categories).every(([key,c])=>id(key)&&validRankCategory(c));
}
export function normalizeAddonConfig(raw:unknown,legacyStaffEnabled=true):AddonConfig {
 const source=isRecord(raw)?raw:{};
 const result=structuredClone(defaultAddonConfig);
 // Old databases only stored the Staff visibility in the navigation row.
 result.addons.staff=legacyStaffEnabled;
 for(const k of ADDON_KEYS){
  const v=source[k]; if(!isRecord(v))continue;
  const candidate={...result,[k]:{...result[k],...v}};
  if(validAddonConfig(candidate))Object.assign(result,{[k]:candidate[k]});
 }
 // Drop obsolete layout selections without removing existing packages or feature values.
 result.ranksTable.categories=Object.fromEntries(Object.entries(result.ranksTable.categories).map(([key,category])=>{const {layout: _legacy,...native}=category as RankCategory & {layout?:unknown};return [key,native];}));
 return result;
}
