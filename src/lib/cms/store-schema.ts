/** Store presentation config. Prices, product eligibility and payments belong to Tebex. */
export type StoreOptions = {
    showFeaturedPackages:boolean; featuredTitle:string; featuredLimit:number; featuredPackageIds:number[];
    categoryIcons:Record<string,string>; showStoreDescription:boolean;
    showTopCustomers:boolean; showRecentPayments:boolean; recentPaymentsLimit:number; showCommunityGoal:boolean;
    showGiftCardInput:boolean; showCreatorCodeInput:boolean; showCouponInput:boolean;
};
export type AnnouncementContent={enabled:boolean;websiteEnabled:boolean;title:string;description:string;endsAt:string;button:{enabled:boolean;text:string;href:string}};
export type GiftingContent={enabled:boolean};
export type StoreContent={options:StoreOptions;announcement:AnnouncementContent;gifting:GiftingContent};
export const STORE_KEYS=['store','announcement','gifting'] as const;
export type StoreKey=typeof STORE_KEYS[number];
export const STORE_LIMITS={featured:24,categories:100,payments:24};
const record=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function fail(s:string):never{throw new Error('Check '+s+'.');}
const object=(v:unknown,field:string)=>record(v)?v:fail(field);
const bool=(v:unknown,field:string)=>typeof v==='boolean'?v:fail(field);
function text(v:unknown,field:string,max:number,required=false,multiline=false){
    if(typeof v!=='string'||v.length>max||(required&&!v.trim())||(multiline?/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/:/\p{C}/u).test(v))fail(field);
    return v.trim();
}
export function positiveId(v:unknown):v is number{return typeof v==='number'&&Number.isSafeInteger(v)&&v>0;}
function count(v:unknown,field:string,max:number){return positiveId(v)&&v<=max?v:fail(field+' (1–'+max+')');}
function href(v:unknown,field:string,required=false){
    const s=text(v,field,2048,required);
    if(!s)return s;
    if(/[\\\x00-\x20\x7f]/.test(s))fail(field);
    if(s.startsWith('/')&&!s.startsWith('//'))return s;
    try{const u=new URL(s);if(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password)return s;}catch{}
    return fail(field+' (use a relative path or HTTP/HTTPS URL)');
}
export function parseStoreOptions(value:unknown):StoreOptions{
    const v=object(value,'Store settings');
    const ids=v.featuredPackageIds;
    if(!Array.isArray(ids)||ids.length>STORE_LIMITS.featured||!ids.every(positiveId)||new Set(ids).size!==ids.length)fail('featured package IDs');
    const icons=object(v.categoryIcons,'category icons');
    const entries=Object.entries(icons);
    if(entries.length>STORE_LIMITS.categories)fail('category icons');
    const categoryIcons=Object.fromEntries(entries.map(([key,val])=>{
        if(!/^[1-9]\d*$/.test(key)||!positiveId(Number(key)))fail('category ID');
        return [key,href(val,'category '+key+' icon URL',true)];
    }));
    return {
        showFeaturedPackages:bool(v.showFeaturedPackages,'Featured packages'),
        featuredTitle:text(v.featuredTitle,'featured heading',100,true),
        featuredLimit:count(v.featuredLimit,'automatic featured limit',STORE_LIMITS.featured),
        featuredPackageIds:[...ids] as number[],categoryIcons,
        showStoreDescription:bool(v.showStoreDescription,'Store description'),
        showTopCustomers:bool(v.showTopCustomers,'Top customer'),
        showRecentPayments:bool(v.showRecentPayments,'Recent payments'),
        recentPaymentsLimit:count(v.recentPaymentsLimit,'recent payments limit',STORE_LIMITS.payments),
        showCommunityGoal:bool(v.showCommunityGoal,'Community goal'),
        showGiftCardInput:bool(v.showGiftCardInput,'Gift card input'),
        showCreatorCodeInput:bool(v.showCreatorCodeInput,'Creator code input'),
        showCouponInput:bool(v.showCouponInput,'Coupon input'),
    };
}
export function parseAnnouncement(value:unknown):AnnouncementContent{
    const v=object(value,'Announcement');
    const enabled=bool(v.enabled,'Store announcement');
    const websiteEnabled=v.websiteEnabled===undefined?false:bool(v.websiteEnabled,'Website announcement');
    const visible=enabled||websiteEnabled;
    const button=object(v.button,'announcement button');
    const buttonEnabled=bool(button.enabled,'announcement button');
    const rawEnd=text(v.endsAt,'announcement end time',80);
    let endsAt='';
    if(rawEnd){
        // Explicit timezone avoids different expiration moments on different clients.
        if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(rawEnd)||!Number.isFinite(Date.parse(rawEnd)))fail('announcement end time (UTC date and time)');
        endsAt=new Date(rawEnd).toISOString();
    }
    return {enabled,websiteEnabled,title:text(v.title,'announcement title',160,visible),description:text(v.description,'announcement description',600,false,true),endsAt,
        button:{enabled:buttonEnabled,text:text(button.text,'announcement button text',60,visible&&buttonEnabled),href:href(button.href,'announcement button URL',visible&&buttonEnabled)}};
}
export function validateStoreContent(value:unknown):{ok:true;store:StoreContent}|{ok:false;error:string}{
    try{
        const v=object(value,'store settings');
        const gifting=object(v.gifting,'gifting');
        return {ok:true,store:{options:parseStoreOptions(v.options),announcement:parseAnnouncement(v.announcement),gifting:{enabled:bool(gifting.enabled,'package gifting')}}};
    }catch(error){return {ok:false,error:error instanceof Error?error.message:'Invalid store settings.'};}
}
export function normalizeStoreContent(settings:unknown,announcement:unknown,gifting:unknown,fallback:StoreContent):StoreContent{
    let options={...fallback.options};
    if(record(settings)){
        // Validate one field at a time: a bad legacy field cannot reset valid sibling settings.
        for(const key of Object.keys(options) as (keyof StoreOptions)[]){
            if(!(key in settings))continue;
            try{options=parseStoreOptions({...options,[key]:settings[key]});}catch{}
        }
    }
    let banner=fallback.announcement;
    if(record(announcement))try{
        const rawButton=record(announcement.button)?announcement.button:{enabled:false};
        banner=parseAnnouncement({...fallback.announcement,...announcement,button:{...fallback.announcement.button,...rawButton}});
    }catch{}
    return {options,announcement:banner,gifting:{enabled:record(gifting)&&typeof gifting.enabled==='boolean'?gifting.enabled:fallback.gifting.enabled}};
}
/** Never invent packages. Explicit selections are shown in their chosen order. */
export function selectFeatured<T extends {id:number}>(packages:T[],options:Pick<StoreOptions,'featuredPackageIds'|'featuredLimit'>):T[]{
    const unique=[...new Map(packages.filter(p=>positiveId(p.id)).map(p=>[p.id,p])).values()];
    return options.featuredPackageIds.length?options.featuredPackageIds.flatMap(id=>unique.filter(p=>p.id===id)):unique.slice(0,options.featuredLimit);
}
