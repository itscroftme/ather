'use client';
import {useEffect,useState} from 'react';
import {FiArrowRight,FiUsers,FiHelpCircle,FiFileText,FiTable,FiLoader,FiTrash2,FiPlus} from 'react-icons/fi';
import {Group,TextField,ImageField} from './EditorFields';
import {type AddonConfig} from '@/lib/cms/addon-schema';
import {type NewsArticle,parseNews} from '@/lib/cms/news-schema';
import {addonInstalled} from '@/lib/cms/addon-installation';
import {useToast} from '@/context/ToastContext';
import styles from './editor.module.css';

export type UpdateAddon=<K extends keyof AddonConfig>(key:K,value:AddonConfig[K])=>void;
const add=(label:string,action:()=>void,disabled=false)=><button type="button" className={styles.addRow} onClick={action} disabled={disabled}><FiPlus/>{label}</button>;
const remove=(label:string,action:()=>void)=><button type="button" className={styles.discardButton} aria-label={'Remove '+label} onClick={action}><FiTrash2/> Remove</button>;
const move=<T,>(arr:T[],index:number,offset:number)=>{const a=[...arr];[a[index],a[index+offset]]=[a[index+offset],a[index]];return a;};
function order<T>({items,index,update}:{items:T[];index:number;update:(a:T[])=>void}){return <div className={styles.addonActions}><button type="button" className={styles.discardButton} disabled={!index} onClick={()=>update(move(items,index,-1))}>↑ Up</button><button type="button" className={styles.discardButton} disabled={index===items.length-1} onClick={()=>update(move(items,index,1))}>↓ Down</button></div>;}
export default function AddonEditor({config,update,installed,openPage,openRanks}:{config:AddonConfig;update:UpdateAddon;installed:string[];openPage:(path:string)=>void;openRanks:()=>void}){
 const cards=[{id:'staff',title:'Staff',description:'Manage staff groups, roles and members.',icon:FiUsers},{id:'faq',title:'FAQ',description:'Organize common questions and answers.',icon:FiHelpCircle},{id:'news',title:'News',description:'Publish server updates and announcements.',icon:FiFileText},{id:'ranksTable',title:'Ranks Table',description:'Compare rank perks and packages in a store category.',icon:FiTable}] as const;
 return <>
 {cards.every(({id})=>!addonInstalled(id,installed))&&<p className={styles.description}>No addons installed.</p>}
 {cards.filter(({id})=>addonInstalled(id,installed)).map(({id,title,description,icon:Icon})=>{
 const active=config.addons[id];
 return <article className={styles.addonCard} key={id}><div className={styles.addonHeading}><Icon/><h2>{title}</h2><span className={active?styles.addonEnabled:styles.addonPending}>{active?'Enabled':'Disabled'}</span></div><p>{description}</p><div className={styles.addonActions}>{active&&<button type="button" className={styles.saveButton} onClick={()=>id==='ranksTable'?openRanks():openPage('/'+id)}>Edit <FiArrowRight/></button>}<button type="button" className={active?styles.discardButton:styles.saveButton} onClick={()=>update('addons',{...config.addons,[id]:!active})}>{active?'Disable':'Enable'}</button></div></article>;
 })}
 </>
}
export function FaqEditor({config,update}:{config:AddonConfig['faq'];update:(v:AddonConfig['faq'])=>void}){
 const groups=config.groups;
 const setGroups=(groups:AddonConfig['faq']['groups'])=>update({...config,groups});
 return <><Group title="FAQ page"><TextField label="FAQ title" value={config.title} maxLength={100} onChange={title=>update({...config,title})}/><TextField label="FAQ description" value={config.description} maxLength={2000} multiline onChange={description=>update({...config,description})}/></Group><Group title="Question groups">
 {groups.map((g,i)=>{const change=(value:typeof g)=>setGroups(groups.map((old,j)=>j===i?value:old));return <div key={i} className={styles.addonCard}><TextField label="Group title" value={g.title} maxLength={100} onChange={title=>change({...g,title})}/>{order({items:groups,index:i,update:setGroups})}
 {g.questions.map((q,j)=>{const setQ=(value:typeof q)=>change({...g,questions:g.questions.map((old,k)=>k===j?value:old)});return <div className={styles.addonNested} key={j}><TextField label="Question" value={q.question} maxLength={200} onChange={question=>setQ({...q,question})}/><TextField label="Answer" value={q.answer} maxLength={4000} multiline onChange={answer=>setQ({...q,answer})}/>{order({items:g.questions,index:j,update:questions=>change({...g,questions})})}{remove('question',()=>change({...g,questions:g.questions.filter((_,k)=>k!==j)}))}</div>;})}
 {add('Add question',()=>change({...g,questions:[...g.questions,{question:'New question',answer:''}]}),g.questions.length>=30)}
 {remove('group',()=>setGroups(groups.filter((_,j)=>i!==j)))}</div>;})}
 {add('Add FAQ group',()=>setGroups([...groups,{title:'New group',questions:[]}]),groups.length>=20)}</Group></>;
}
const empty=():NewsArticle=>({slug:'',title:'',description:'',content:'',image:'',published:false,published_at:new Date().toISOString().slice(0,10)});
export function NewsEditor({config,update,goTo}:{config:AddonConfig['news'];update:(v:AddonConfig['news'])=>void;goTo:(path:string,showPreview?:boolean)=>void}){
 const [articles,setArticles]=useState<NewsArticle[]>([]);
 const [article,setArticle]=useState<NewsArticle|null>(null);
 const [original,setOriginal]=useState<NewsArticle|null>(null);
 const [busy,setBusy]=useState(false);
 const [loaded,setLoaded]=useState(false);
 const [error,setError]=useState('');
 const toast=useToast();
 const dirty=!!article&&JSON.stringify(article)!==JSON.stringify(original);
 useEffect(()=>{const c=new AbortController();fetch('/api/admin/news',{signal:c.signal}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.message);if(!c.signal.aborted){setArticles(d.articles);setLoaded(true);}}).catch(e=>{if(!c.signal.aborted)setError(e.message||'Unable to load news.');});return()=>c.abort();},[]);
 useEffect(()=>{if(!dirty)return;const guarded=(e:Event)=>{if(!window.confirm('Discard unsaved article changes?'))e.preventDefault();};window.addEventListener('ather:leave-news',guarded);return()=>window.removeEventListener('ather:leave-news',guarded);},[dirty]);
 useEffect(()=>{if(!dirty)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);
 const choose=(a:NewsArticle|null)=>{if(dirty&&!confirm('Discard unsaved article changes?'))return;setArticle(a);setOriginal(a&&articles.some(x=>x.slug===a.slug)?a:null);};
 async function saveArticle(){if(!article||!parseNews(article)||busy)return;setBusy(true);try{const r=await fetch('/api/admin/news',{method:original?'PUT':'POST',headers:{'content-type':'application/json'},body:JSON.stringify(article)});const d=await r.json();if(!r.ok)throw new Error(d.message);setArticles(list=>[d.article,...list.filter(x=>x.slug!==d.article.slug)]);setArticle(d.article);setOriginal(d.article);toast.success('Article saved.');goTo('/news/'+d.article.slug,false);}catch(e){toast.error(e instanceof Error?e.message:'Unable to save article.');}finally{setBusy(false);}}
 async function deleteArticle(){if(!original||!confirm('Delete this article permanently?'))return;setBusy(true);try{const r=await fetch('/api/admin/news?slug='+encodeURIComponent(original.slug),{method:'DELETE'});if(!r.ok)throw new Error((await r.json()).message);setArticles(list=>list.filter(x=>x.slug!==original.slug));setArticle(null);setOriginal(null);toast.success('Article deleted.');goTo('/news',false);}catch(e){toast.error(e instanceof Error?e.message:'Unable to delete article.');}finally{setBusy(false);}}
 return <><Group title="News page"><TextField label="News title" value={config.title} maxLength={100} onChange={title=>update({...config,title})}/><TextField label="News description" value={config.description} maxLength={2000} multiline onChange={description=>update({...config,description})}/></Group><Group title="Articles">
 <p className={styles.description}>Articles are saved independently of website settings. Drafts and future-dated articles are visible only in the authenticated preview.</p>
 {error?<p role="alert">{error}</p>:!loaded?<div role="status" aria-label="Loading articles" className={styles.skeletonList}>{[0,1,2].map(i=><span key={i} className={styles.skeletonLine}/>)}</div>:<>{add('New article',()=>choose(empty()),busy)}{articles.map(a=><button type="button" className={styles.pageSelect} key={a.slug} disabled={busy} onClick={()=>choose(a)}><FiFileText/><span>{a.title}</span><small>{a.published?'Published / scheduled':'Draft'}</small></button>)}</>}
 {article&&<fieldset className={styles.editFields} disabled={busy}>
 <TextField label="Article title" value={article.title} maxLength={160} onChange={title=>setArticle({...article,title})}/>
 <label className={styles.field}><span>Article slug</span><input className={styles.editInput} aria-label="Article slug" disabled={!!original} maxLength={100} value={article.slug} onChange={e=>setArticle({...article,slug:e.target.value})} placeholder="server-update"/></label>
 <TextField label="Summary" value={article.description} maxLength={1000} multiline onChange={description=>setArticle({...article,description})}/>
 <ImageField label="Cover image" value={article.image} onChange={image=>setArticle(prev=>prev?{...prev,image}:prev)}/>
 <TextField label="Article content (Markdown)" value={article.content} maxLength={30000} multiline onChange={content=>setArticle({...article,content})}/>
 <label className={styles.field}><span>Publication date</span><input type="date" className={styles.editInput} value={article.published_at} onChange={e=>setArticle({...article,published_at:e.target.value})}/></label>
 <label className={styles.toggleRow}><span>Published</span><input type="checkbox" role="switch" checked={article.published} onChange={e=>setArticle({...article,published:e.target.checked})}/></label>
 <div className={styles.addonActions}><button type="button" className={styles.saveButton} disabled={!parseNews(article)||!dirty||busy} onClick={saveArticle}>{busy?<FiLoader className={styles.spin}/>:'Save article'}</button>{original&&<><button type="button" className={styles.discardButton} onClick={()=>goTo('/news/'+original.slug)}>Preview</button><button type="button" className={styles.discardButton} onClick={deleteArticle}><FiTrash2/> Delete</button></>}</div>
 </fieldset>}
 </Group></>;
}
