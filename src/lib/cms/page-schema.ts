/** Native page content is public plaintext, never HTML or credentials. */
export type HomeContent = { title:string; description:string };
export type Rule = { id:string; title:string; description:string };
export type RuleCategory = { id:string; title:string; rules:Rule[] };
export type RulesContent = { title:string; categories:RuleCategory[] };
export type VoteLink = { id:string; siteName:string; url:string };
export type VoteContent = { title:string; rewardDescription:string; voteLinks:VoteLink[]; configured:true };
export type StaffGroup = { id:string; title:string; role:string; color:string; members:string[] };
export type StaffContent = { title:string; description:string; groups:StaffGroup[] };
export type NavigationContent = { homeLabel:string; rulesLabel:string; voteLabel:string; staffLabel:string; rules:boolean; vote:boolean; staff:boolean };
export type PageContent = { home:HomeContent; rules:RulesContent; vote:VoteContent; staff:StaffContent; navigation:NavigationContent };
export const PAGE_KEYS = ['home','rules','vote','staff','navigation'] as const;
export const PAGE_LIMITS = { categories:12, rulesPerCategory:30, voteLinks:24, staffGroups:16, membersPerGroup:30 };
type RecordValue = Record<string,unknown>;
const record = (v:unknown): v is RecordValue => !!v && typeof v==='object' && !Array.isArray(v);
function fail(field:string):never { throw new Error('Check '+field+'.'); }
function object(v:unknown,field:string):RecordValue { if(!record(v))fail(field);return v; }
function string(v:unknown,field:string,max:number,required=true,multiline=false) {
    if(typeof v!=='string'||v.length>max||(required&&!v.trim())||(multiline?/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/:/[\p{C}]/u).test(v))fail(field);
    return v.trim();
}
function id(v:unknown,field:string) {
    const value=string(v,field,72);
    if(!/^[a-zA-Z0-9_-]+$/.test(value))fail(field);
    return value;
}
function list<T>(v:unknown,field:string,max:number,parse:(value:unknown,index:number)=>T):T[] {
    if(!Array.isArray(v)||v.length>max)fail(field);
    return v.map((item,index)=>parse(item,index));
}
function unique<T extends {id:string}>(items:T[],field:string) {
    if(new Set(items.map(item=>item.id)).size!==items.length)fail(field+' (duplicate IDs)');
    return items;
}
function bool(v:unknown,field:string) { if(typeof v!=='boolean')fail(field);return v; }
function url(v:unknown,field:string) {
    const value=string(v,field,2048);
    if(/[\\\x00-\x20\x7f]/.test(value))fail(field);
    try { const parsed=new URL(value);if(!['http:','https:'].includes(parsed.protocol)||parsed.username||parsed.password)fail(field); }
    catch { fail(field+' (HTTP or HTTPS URL required)'); }
    return value;
}
const title=(v:unknown,field:string)=>string(v,field,100);
const description=(v:unknown,field:string,max=4000)=>string(v,field,max,false,true);
export const parsers:{[K in keyof PageContent]:(value:unknown)=>PageContent[K]} = {
    home(value) {
        const v=object(value,'Home');
        return {title:title(v.title,'Home title'),description:description(v.description,'Home description',8000)};
    },
    rules(value) {
        const v=object(value,'Rules');
        return {title:title(v.title,'Rules heading'),categories:unique(list(v.categories,'rule categories',PAGE_LIMITS.categories,(item,i)=>{
            const c=object(item,'rule category');
            const label='rule category '+(i+1);
            return {id:id(c.id,label),title:title(c.title,label+' title'),rules:unique(list(c.rules,label+' rules',PAGE_LIMITS.rulesPerCategory,(raw,j)=>{
                const r=object(raw,'rule');
                const name=label+', rule '+(j+1);
                return {id:id(r.id,name),title:title(r.title,name+' title'),description:description(r.description,name+' description',2000)};
            }),label+' rules')};
        }),'rule categories')};
    },
    vote(value) {
        const v=object(value,'Vote');
        return {title:title(v.title,'Vote title'),rewardDescription:description(v.rewardDescription,'Vote description',2000),configured:true,voteLinks:unique(list(v.voteLinks,'voting links',PAGE_LIMITS.voteLinks,(item,i)=>{
            const l=object(item,'voting link');const label='voting link '+(i+1);
            return {id:id(l.id,label),siteName:title(l.siteName,label+' name'),url:url(l.url,label+' URL')};
        }),'voting links')};
    },
    staff(value) {
        const v=object(value,'Staff');
        return {title:title(v.title,'Staff title'),description:description(v.description,'Staff description',2000),groups:unique(list(v.groups,'staff groups',PAGE_LIMITS.staffGroups,(item,i)=>{
            const g=object(item,'staff group');const label='staff group '+(i+1);
            const color=string(g.color,label+' badge color',7).toUpperCase();
            if(!/^#[0-9A-F]{6}$/.test(color))fail(label+' badge color');
            const members=list(g.members,label+' members',PAGE_LIMITS.membersPerGroup,(raw,j)=>{
                const name=string(raw,label+', username '+(j+1),32);
                if(!/^[A-Za-z0-9_. -]+$/.test(name))fail(label+', username '+(j+1));
                return name;
            });
            if(new Set(members.map(name=>name.toLowerCase())).size!==members.length)fail(label+' (duplicate usernames)');
            return {id:id(g.id,label),title:title(g.title,label+' heading'),role:string(g.role,label+' role',40),color,members};
        }),'staff groups')};
    },
    navigation(value) {
        const v=object(value,'Navigation');
        return {homeLabel:string(v.homeLabel,'Home navigation label',24),rulesLabel:string(v.rulesLabel,'Rules navigation label',24),voteLabel:string(v.voteLabel,'Vote navigation label',24),staffLabel:string(v.staffLabel,'Staff navigation label',24),rules:bool(v.rules,'Rules navigation'),vote:bool(v.vote,'Vote navigation'),staff:bool(v.staff,'Staff navigation')};
    },
};
export function validatePageContent(value:unknown):{ok:true;pages:PageContent}|{ok:false;error:string} {
    try {
        const v=object(value,'page settings');
        const pages=Object.fromEntries(PAGE_KEYS.map(key=>[key,parsers[key](v[key])])) as PageContent;
        if(JSON.stringify(pages).length>240_000)fail('page content size (reduce the total text)');
        return {ok:true,pages};
    } catch(error) {return {ok:false,error:error instanceof Error?error.message:'Invalid page settings.'};}
}
/** Handle Phase 01–03 rows, including the old vote fallback and staff group IDs. */
export function normalizePageContent(rows:Record<string,unknown>,fallback:PageContent):PageContent {
    const out={...fallback};
    for(const key of PAGE_KEYS) {
        const raw=rows[key];
        if(!record(raw))continue;
        let value:RecordValue={...fallback[key],...raw};
        if(key==='vote' && Array.isArray(raw.voteLinks) && raw.voteLinks.length===0 && raw.configured!==true)
            value={...value,voteLinks:fallback.vote.voteLinks};
        if(key==='staff'&&Array.isArray(raw.groups))
            value={...value,groups:raw.groups.map((g,i)=>record(g)?{id:'staff-'+(i+1),...g}:g)};
        try {Object.assign(out,{[key]:parsers[key](value)});}catch { /* Malformed row cannot poison other native pages. */ }
    }
    return out;
}
