'use client';
import {useEffect,useState} from 'react';
import {FiArrowRight,FiArrowUp,FiArrowDown,FiCheck,FiImage,FiPlus,FiRefreshCw,FiTrash2,FiGrid} from 'react-icons/fi';
import {CmsSelect} from './CmsSelect';
import {Group,TextField,ImageField} from './EditorFields';
import {positiveId,STORE_LIMITS,type StoreContent,type StoreOptions} from '@/lib/cms/store-schema';
import {safeConfigHref} from '@/lib/config-links';
import styles from './editor.module.css';

type Item={id:number;name:string;image?:string;slug?:string};
type Catalog={packages:Item[];categories:Item[]};
type Tab='packages'|'categories'|'widgets'|'announcement'|'checkout';
function Toggle({label,value,onChange}:{label:string;value:boolean;onChange:(v:boolean)=>void}){
    return <label className={styles.toggleRow}><span>{label}</span><input role="switch" type="checkbox" aria-label={label} checked={value} onChange={e=>onChange(e.target.checked)}/></label>;
}
function CountField({label,value,max,onChange}:{label:string;value:number;max:number;onChange:(v:number)=>void}){
    return <CmsSelect label={label} value={String(value)} options={Array.from({length:max},(_,i)=>({value:String(i+1),label:String(i+1)}))} onChange={v=>onChange(Number(v))}/>;
}
function parseCatalog(input:unknown):Catalog{
    if(!Array.isArray(input))throw new Error('Invalid catalog.');
    const categories=new Map<number,Item>(),packages=new Map<number,Item>();
    for(const c of input){
        if(!c||!positiveId(c.id))continue;
        categories.set(c.id,{id:c.id,name:typeof c.name==='string'?c.name:'Category #'+c.id,slug:typeof c.slug==='string'?c.slug:undefined,image:safeConfigHref(c.image_url)||undefined});
        if(Array.isArray(c.packages))for(const p of c.packages){
            if(!p||!positiveId(p.id))continue;
            packages.set(p.id,{id:p.id,name:typeof p.name==='string'?p.name:'Package #'+p.id,image:safeConfigHref(p.image)||safeConfigHref(p.icon)||undefined});
        }
    }
    return {categories:[...categories.values()],packages:[...packages.values()]};
}
function CatalogPicker({items,label,used,onAdd,available,limit}:{items:Item[];label:string;used:number[];onAdd:(id:number)=>void;available:boolean;limit:number}){
    const [manual,setManual]=useState('');
    const [query,setQuery]=useState('');
    const id=Number(manual);
    const canAdd=/^[1-9]\d*$/.test(manual)&&positiveId(id)&&!used.includes(id)&&used.length<limit;
    const matches=items.filter(item=>!used.includes(item.id)&&(!query||item.name.toLowerCase().includes(query.toLowerCase())||String(item.id).includes(query)));
    return <div className={styles.catalogPicker}>
        {available&&items.length>0&&<>
            <label className={styles.field}><span>Search {label.toLowerCase()}s</span><input aria-label={'Search '+label.toLowerCase()+'s'} className={styles.editInput} placeholder="Search by name or ID" value={query} onChange={e=>setQuery(e.target.value)}/></label>
            <CmsSelect label={'Select '+label.toLowerCase()} value="" disabled={used.length>=limit} placeholder={matches.length?'Choose from Tebex':'No matching entries'} options={matches.slice(0,250).map(item=>({value:String(item.id),label:item.name+' (#'+item.id+')'}))} onChange={v=>{const n=Number(v);if(positiveId(n)&&!used.includes(n))onAdd(n);}}/>

        </>}
        <label className={styles.field}><span>{label} ID</span><div className={styles.manualId}>
            <input className={styles.editInput} inputMode="numeric" aria-label={label+' ID'} placeholder="Enter ID" maxLength={16} value={manual} onChange={e=>setManual(e.target.value)}/>
            <button type="button" className={styles.storeAdd} disabled={!canAdd} aria-label={'Add '+label.toLowerCase()+' by ID'} onClick={()=>{onAdd(id);setManual('');}}><FiPlus/> Add</button>
        </div></label>
    </div>;
}
function PreviewIcon({url}:{url:string|undefined}){
    const [failed,setFailed]=useState(false);
    return url&&!failed?<img src={url} alt="" onError={()=>setFailed(true)} className={styles.storeThumb}/>:<span className={styles.storeThumb}><FiImage/></span>;
}
export default function StoreEditor({store,update,goTo,tab}:{tab:Tab;store:StoreContent;update:<K extends keyof StoreContent>(key:K,value:StoreContent[K])=>void;goTo:(path:string,showPreview?:boolean)=>void}){
    const [catalog,setCatalog]=useState<Catalog>({packages:[],categories:[]});
    const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
    const [attempt,retry]=useState(0);
    useEffect(()=>{
        if(tab!=='packages'&&tab!=='categories')return;
        const controller=new AbortController();
        fetch('/api/tebex/categories',{credentials:'omit',cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])})
            .then(async response=>{const data=await response.json();if(!response.ok||!data.success)throw new Error();return parseCatalog(data.data);})
            .then(data=>{if(!controller.signal.aborted){setCatalog(data);setStatus('ready');}})
            .catch(()=>{if(!controller.signal.aborted)setStatus('error');});
        return ()=>controller.abort();
    },[attempt,tab]);
    const o=store.options,a=store.announcement;
    const change=<K extends keyof StoreOptions>(key:K,value:StoreOptions[K])=>update('options',{...o,[key]:value});
    const move=(index:number,offset:number)=>{
        const ids=[...o.featuredPackageIds];const target=index+offset;
        if(target>=0&&target<ids.length){[ids[index],ids[target]]=[ids[target],ids[index]];change('featuredPackageIds',ids);}
    };
    const removeIcon=(id:string)=>{const next={...o.categoryIcons};delete next[id];change('categoryIcons',next);};
    const addIcon=(id:number)=>change('categoryIcons',{...o.categoryIcons,[String(id)]:''});
    const announcementButton=(value:Partial<typeof a.button>)=>update('announcement',{...a,button:{...a.button,...value}});
    return <>
        {(tab==='packages'||tab==='categories')&&<>
            <Group title="Tebex catalog">
                <div className={styles.catalogStatus}>
                    <span>{status==='loading'?<span className={styles.skeletonLine} role="status" aria-label="Loading catalog"/>:status==='ready'?<><FiCheck/> {catalog.categories.length} categories · {catalog.packages.length} packages</>:'Catalog unavailable'}</span>
                    <button className={styles.storeIconButton} type="button" disabled={status==='loading'} aria-label="Reload Tebex catalog" onClick={()=>{setStatus('loading');retry(x=>x+1);}}><FiRefreshCw/></button>
                </div>
                {status==='error'&&<p className={styles.description}>Check your Tebex connection or enter existing IDs manually.</p>}
            </Group>
        </>}
        {tab==='packages'&&<>
            <Group title="Featured packages">
                <Toggle label="Show featured packages" value={o.showFeaturedPackages} onChange={v=>change('showFeaturedPackages',v)}/>
                <TextField label="Featured heading" value={o.featuredTitle} maxLength={100} onChange={v=>change('featuredTitle',v)}/>
                <p className={styles.description}>Select packages in display order. If empty, the store shows up to the automatic limit.</p>
                <CountField label="Automatic featured limit" value={o.featuredLimit} max={STORE_LIMITS.featured} onChange={v=>change('featuredLimit',v)}/>
                <div className={styles.nestedList}>
                    {o.featuredPackageIds.map((id,index)=>{
                        const item=catalog.packages.find(p=>p.id===id);
                        return <div key={id} className={styles.storeItem}>
                            <PreviewIcon key={item?.image||'none'} url={item?.image}/>
                            <span className={styles.storeItemText}><strong>{item?.name||'Package #'+id}</strong><small>#{id}{status==='ready'&&!item?' · Unavailable':''}</small></span>
                            <div className={styles.rowActions}>
                                <button type="button" aria-label={'Move package '+id+' up'} disabled={index===0} onClick={()=>move(index,-1)}><FiArrowUp/></button>
                                <button type="button" aria-label={'Move package '+id+' down'} disabled={index===o.featuredPackageIds.length-1} onClick={()=>move(index,1)}><FiArrowDown/></button>
                                <button type="button" className={styles.removeRow} aria-label={'Remove featured package '+id} onClick={()=>change('featuredPackageIds',o.featuredPackageIds.filter(p=>p!==id))}><FiTrash2/></button>
                            </div>
                        </div>;
                    })}
                </div>
                <CatalogPicker label="Package" used={o.featuredPackageIds} items={catalog.packages} available={status==='ready'} limit={STORE_LIMITS.featured} onAdd={id=>change('featuredPackageIds',[...o.featuredPackageIds,id])}/>
                <Toggle label="Show Tebex store description" value={o.showStoreDescription} onChange={v=>change('showStoreDescription',v)}/>
            </Group>
        </>}
        {tab==='categories'&&<>
            <Group title="Category icons">
                <p className={styles.description}>Override a Tebex category image using a relative asset path or image URL.</p>
                {Object.entries(o.categoryIcons).map(([id,url])=>{
                    const item=catalog.categories.find(c=>String(c.id)===id);
                    return <div key={id} className={styles.listCard}>
                        <div className={styles.listHeading}>
                            <PreviewIcon key={url} url={safeConfigHref(url)||undefined}/>
                            <span className={styles.storeItemText}><strong>{item?.name||'Category #'+id}</strong><small>#{id}</small></span>
                            <div className={styles.rowActions}><button type="button" className={styles.removeRow} aria-label={'Remove category icon '+id} onClick={()=>removeIcon(id)}><FiTrash2/></button></div>
                        </div>
                        <div className={styles.listBody}>
                            <ImageField label={'Icon URL for category '+id} value={url} maxLength={2048} placeholder="/images/ranks.webp" onChange={v=>change('categoryIcons',{...o.categoryIcons,[id]:v})}/>
                            {item&&<button type="button" className={styles.pageRow} onClick={()=>goTo('/store/'+encodeURIComponent(item.slug||item.name.toLowerCase().trim().replace(/\s+/g,'-')))}>Preview category <FiArrowRight/></button>}
                        </div>
                    </div>;
                })}
                <CatalogPicker label="Category" used={Object.keys(o.categoryIcons).map(Number)} items={catalog.categories} available={status==='ready'} limit={STORE_LIMITS.categories} onAdd={addIcon}/>
            </Group>
        </>}
        {tab==='widgets'&&<Group title="Community widgets">
            <Toggle label="Show top customer" value={o.showTopCustomers} onChange={v=>change('showTopCustomers',v)}/>
            <Toggle label="Show recent payments" value={o.showRecentPayments} onChange={v=>change('showRecentPayments',v)}/>
            <CountField label="Recent payments limit" value={o.recentPaymentsLimit} max={STORE_LIMITS.payments} onChange={v=>change('recentPaymentsLimit',v)}/>
            <Toggle label="Show community goal" value={o.showCommunityGoal} onChange={v=>change('showCommunityGoal',v)}/>
            <p className={styles.description}>Widgets display real Tebex sidebar data when configured there.</p>
        </Group>}
        {tab==='announcement'&&<Group title="Announcement">
            <Toggle label="Show on main website" value={a.websiteEnabled} onChange={websiteEnabled=>{update('announcement',{...a,websiteEnabled});if(websiteEnabled)goTo('/',false);}}/>
            <Toggle label="Show in store" value={a.enabled} onChange={enabled=>{update('announcement',{...a,enabled});if(enabled)goTo('/store',false);}}/>
            <TextField label="Announcement title" value={a.title} maxLength={160} onChange={title=>update('announcement',{...a,title})}/>
            <TextField label="Announcement description" value={a.description} maxLength={600} multiline onChange={description=>update('announcement',{...a,description})}/>
            <label className={styles.field}><span>Ends at (UTC, optional)</span><input aria-label="Announcement end time UTC" className={styles.editInput} type="datetime-local" value={a.endsAt?a.endsAt.slice(0,16):''} onChange={e=>update('announcement',{...a,endsAt:e.target.value?e.target.value+':00Z':''})}/></label>
            {a.endsAt&&<button type="button" className={styles.pageRow} onClick={()=>update('announcement',{...a,endsAt:''})}>Remove countdown <FiTrash2/></button>}
            <Toggle label="Show announcement button" value={a.button.enabled} onChange={enabled=>announcementButton({enabled})}/>
            <TextField label="Button text" value={a.button.text} maxLength={60} onChange={text=>announcementButton({text})}/>
            <TextField label="Button link" value={a.button.href} maxLength={2048} placeholder="/store/ranks" onChange={href=>announcementButton({href})}/>
        </Group>}
        {tab==='checkout'&&<>
            <Group title="Package gifting">
                <Toggle label="Enable package gifting" value={store.gifting.enabled} onChange={enabled=>update('gifting',{enabled})}/>
                <p className={styles.description}>Gifting must also be supported by the package in Tebex. Disabling this blocks new gift requests.</p>
            </Group>
            <Group title="Cart code buttons">
                <Toggle label="Show gift card input" value={o.showGiftCardInput} onChange={v=>change('showGiftCardInput',v)}/>
                <Toggle label="Show creator code input" value={o.showCreatorCodeInput} onChange={v=>change('showCreatorCodeInput',v)}/>
                <Toggle label="Show coupon input" value={o.showCouponInput} onChange={v=>change('showCouponInput',v)}/>
                <p className={styles.description}>Visibility only. Applied codes remain removable; Tebex controls actual code redemption. These controls are visible in a populated cart, not the isolated editor basket.</p>
            </Group>
        </>}
    </>;
}
