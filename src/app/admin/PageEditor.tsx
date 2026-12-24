'use client';
import { useState, type ReactNode } from 'react';
import {
    FiPlus,FiChevronDown,FiChevronRight,FiArrowUp,FiArrowDown,FiTrash2,
    FiHome,FiShield,FiCheckSquare,FiUsers,FiFileText,
} from 'react-icons/fi';
import {FaqEditor,NewsEditor,type UpdateAddon} from './AddonEditor';
import type {AddonConfig} from '@/lib/cms/addon-schema';
import { Group,TextField } from './EditorFields';
import { PAGE_LIMITS, type PageContent, type RuleCategory, type StaffGroup } from '@/lib/cms/page-schema';
import styles from './editor.module.css';

const native=[
    {id:'home',path:'/',label:'Home',icon:FiHome},
    {id:'rules',path:'/rules',label:'Rules',icon:FiShield},
    {id:'vote',path:'/vote',label:'Vote',icon:FiCheckSquare},
] as const;
type UpdatePage=<K extends keyof PageContent>(key:K,value:PageContent[K])=>void;
const createId=()=> 'cms-'+Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('');
const replace=<T,>(items:T[],index:number,value:T)=>items.map((item,i)=>i===index?value:item);
const remove=<T,>(items:T[],index:number)=>items.filter((_,i)=>i!==index);
function move<T>(items:T[],index:number,offset:number){
    const next=[...items];const target=index+offset;
    if(target>=0&&target<next.length)[next[index],next[target]]=[next[target],next[index]];
    return next;
}
function AddButton({label,onClick,disabled=false}:{label:string;onClick:()=>void;disabled?:boolean}){
    return <button type="button" className={styles.addRow} onClick={onClick} disabled={disabled}><FiPlus/>{label}</button>;
}
function RowActions({label,index,total,onMove,onRemove}:{label:string;index:number;total:number;onMove:(offset:number)=>void;onRemove:()=>void}){
    return <div className={styles.rowActions}>
        <button type="button" aria-label={'Move '+label+' up'} title="Move up" disabled={index===0} onClick={()=>onMove(-1)}><FiArrowUp/></button>
        <button type="button" aria-label={'Move '+label+' down'} title="Move down" disabled={index===total-1} onClick={()=>onMove(1)}><FiArrowDown/></button>
        <button type="button" aria-label={'Remove '+label} title="Remove" className={styles.removeRow} onClick={onRemove}><FiTrash2/></button>
    </div>;
}
function ListCard({label,detail,initialOpen=false,actions,children}:{label:string;detail?:string;initialOpen?:boolean;actions:ReactNode;children:ReactNode}){
    const [open,setOpen]=useState(initialOpen);
    return <div className={styles.listCard}>
        <div className={styles.listHeading}>
            <button type="button" className={styles.listToggle} aria-expanded={open} onClick={()=>setOpen(!open)}>
                {open?<FiChevronDown/>:<FiChevronRight/>}
                <span><strong>{label}</strong>{detail&&<small>{detail}</small>}</span>
            </button>
            {actions}
        </div>
        {open&&<div className={styles.listBody}>{children}</div>}
    </div>;
}
function RuleCategoryEditor({category,update}:{category:RuleCategory;update:(c:RuleCategory)=>void}){
    const rules=category.rules;
    return <>
        <TextField label="Category title" value={category.title} maxLength={100} onChange={title=>update({...category,title})}/>
        <div className={styles.nestedList}>
            {rules.map((rule,i)=><ListCard key={rule.id} label={rule.title||'Untitled rule'} initialOpen={rule.id.startsWith('cms-')} actions={<RowActions label={'rule '+(i+1)} index={i} total={rules.length} onMove={offset=>update({...category,rules:move(rules,i,offset)})} onRemove={()=>update({...category,rules:remove(rules,i)})}/>}>
                <TextField label="Rule title" value={rule.title} maxLength={100} onChange={title=>update({...category,rules:replace(rules,i,{...rule,title})})}/>
                <TextField label="Rule description" value={rule.description} maxLength={2000} multiline onChange={description=>update({...category,rules:replace(rules,i,{...rule,description})})}/>
            </ListCard>)}
            <AddButton label="Add rule" disabled={rules.length>=PAGE_LIMITS.rulesPerCategory} onClick={()=>update({...category,rules:[...rules,{id:createId(),title:'New rule',description:''}]})}/>
        </div>
    </>;
}
function StaffGroupEditor({group,update}:{group:StaffGroup;update:(group:StaffGroup)=>void}){
    return <>
        <TextField label="Group heading" value={group.title} maxLength={100} onChange={title=>update({...group,title})}/>
        <TextField label="Role badge" value={group.role} maxLength={40} onChange={role=>update({...group,role})}/>
        <div className={styles.colorEditor}>
            <label>Badge color</label>
            <div className={styles.colorInput}>
                <input aria-label="Badge color picker" type="color" value={/^#[0-9a-f]{6}$/i.test(group.color)?group.color:'#89929F'} onChange={e=>update({...group,color:e.target.value.toUpperCase()})}/>
                <input aria-label="Badge color" value={group.color} maxLength={7} spellCheck={false} onChange={e=>update({...group,color:e.target.value})}/>
            </div>
        </div>
        <div className={styles.nestedList}>
            {group.members.map((username,i)=><div key={i} className={styles.memberRow}>
                <TextField label={'Minecraft username '+(i+1)} value={username} maxLength={32} placeholder="Player name" onChange={name=>update({...group,members:replace(group.members,i,name)})}/>
                <RowActions label={'member '+(i+1)} index={i} total={group.members.length} onMove={offset=>update({...group,members:move(group.members,i,offset)})} onRemove={()=>update({...group,members:remove(group.members,i)})}/>
            </div>)}
            <AddButton label="Add staff member" disabled={group.members.length>=PAGE_LIMITS.membersPerGroup} onClick={()=>update({...group,members:[...group.members,'']})}/>
        </div>
    </>;
}
export default function PageEditor({content,update,path,goTo,pages,addonConfig,updateAddon}:{addonConfig:AddonConfig;updateAddon:UpdateAddon;content:PageContent;update:UpdatePage;path:string|null;goTo:(path:string,showPreview?:boolean)=>void;pages:{label:string;path:string}[]}){
    const nativePage=native.find(item=>item.path===path);
    const active=path==='/staff'&&addonConfig.addons.staff&&pages.some(page=>page.path==='/staff')?'staff':nativePage?.id;
    const nav=content.navigation;

    if(!path)return <>
        <Group title="Website pages">
            <div className={styles.nativePageList}>
                {native.map(item=>{
                    const Icon=item.icon;
                    return <button key={item.id} type="button" className={styles.pageSelect} aria-label={'Edit '+item.label+' page'} aria-current={active===item.id?'page':undefined} onClick={()=>goTo(item.path,false)}>
                        <Icon/><span>{item.label}</span>{item.id!=='home'&&!nav[item.id]&&<small>Hidden</small>}<FiChevronRight/>
                    </button>;
                })}
            {pages.filter(page=>['/staff','/faq','/news'].includes(page.path)).map(page=><button key={page.path} type="button" className={styles.pageSelect} aria-label={'Edit '+page.label+' page'} aria-current={path===page.path?'page':undefined} onClick={()=>goTo(page.path,false)}>{page.path==='/staff'?<FiUsers/>:<FiFileText/>}<span>{page.label}</span><small>Addon</small><FiChevronRight/></button>)}
            </div>
        </Group>
    </>;
    return <>
        {active?<div key={active} className={styles.pageFields}>
            {active==='home'&&<Group title="Welcome content">
                <TextField label="Welcome title" value={content.home.title} maxLength={100} onChange={title=>update('home',{...content.home,title})}/>
                <TextField label="Welcome description" value={content.home.description} maxLength={8000} multiline onChange={description=>update('home',{...content.home,description})}/>
            </Group>}
            {active==='rules'&&<>
                <Group title="Rules page"><TextField label="Rules heading" value={content.rules.title} maxLength={100} onChange={title=>update('rules',{...content.rules,title})}/></Group>
                <Group title="Rule categories">
                    {content.rules.categories.map((category,i)=><ListCard key={category.id} label={category.title||'Untitled category'} detail={category.rules.length+' rules'} initialOpen={i===0||category.id.startsWith('cms-')} actions={<RowActions label={'category '+(i+1)} index={i} total={content.rules.categories.length} onMove={offset=>update('rules',{...content.rules,categories:move(content.rules.categories,i,offset)})} onRemove={()=>update('rules',{...content.rules,categories:remove(content.rules.categories,i)})}/>}>
                        <RuleCategoryEditor category={category} update={value=>update('rules',{...content.rules,categories:replace(content.rules.categories,i,value)})}/>
                    </ListCard>)}
                    <AddButton label="Add category" disabled={content.rules.categories.length>=PAGE_LIMITS.categories} onClick={()=>update('rules',{...content.rules,categories:[...content.rules.categories,{id:createId(),title:'New category',rules:[]}]})}/>
                </Group>
            </>}
            {active==='vote'&&<>
                <Group title="Vote page">
                    <TextField label="Vote title" value={content.vote.title} maxLength={100} onChange={title=>update('vote',{...content.vote,title})}/>
                    <TextField label="Vote description" value={content.vote.rewardDescription} maxLength={2000} multiline onChange={rewardDescription=>update('vote',{...content.vote,rewardDescription})}/>
                </Group>
                <Group title="Voting links">
                    {content.vote.voteLinks.map((link,i)=><ListCard key={link.id} label={link.siteName||'Untitled link'} initialOpen={i===0||link.id.startsWith('cms-')} actions={<RowActions label={'voting link '+(i+1)} index={i} total={content.vote.voteLinks.length} onMove={offset=>update('vote',{...content.vote,voteLinks:move(content.vote.voteLinks,i,offset)})} onRemove={()=>update('vote',{...content.vote,voteLinks:remove(content.vote.voteLinks,i)})}/>}>
                        <TextField label="Site name" value={link.siteName} maxLength={100} onChange={siteName=>update('vote',{...content.vote,voteLinks:replace(content.vote.voteLinks,i,{...link,siteName})})}/>
                        <TextField label="Voting URL" value={link.url} maxLength={2048} placeholder="https://..." onChange={url=>update('vote',{...content.vote,voteLinks:replace(content.vote.voteLinks,i,{...link,url})})}/>
                    </ListCard>)}
                    <AddButton label="Add voting link" disabled={content.vote.voteLinks.length>=PAGE_LIMITS.voteLinks} onClick={()=>update('vote',{...content.vote,voteLinks:[...content.vote.voteLinks,{id:createId(),siteName:'New voting site',url:''}]})}/>
                </Group>
            </>}
            {active==='staff'&&<>
                <Group title="Staff page">
                    <TextField label="Staff title" value={content.staff.title} maxLength={100} onChange={title=>update('staff',{...content.staff,title})}/>
                    <TextField label="Staff description" value={content.staff.description} maxLength={2000} multiline onChange={description=>update('staff',{...content.staff,description})}/>
                </Group>
                <Group title="Staff groups">
                    {content.staff.groups.map((group,i)=><ListCard key={group.id} label={group.title||'Untitled group'} detail={group.members.length+' players'} initialOpen={i===0||group.id.startsWith('cms-')} actions={<RowActions label={'staff group '+(i+1)} index={i} total={content.staff.groups.length} onMove={offset=>update('staff',{...content.staff,groups:move(content.staff.groups,i,offset)})} onRemove={()=>update('staff',{...content.staff,groups:remove(content.staff.groups,i)})}/>}>
                        <StaffGroupEditor group={group} update={value=>update('staff',{...content.staff,groups:replace(content.staff.groups,i,value)})}/>
                    </ListCard>)}
                    <AddButton label="Add staff group" disabled={content.staff.groups.length>=PAGE_LIMITS.staffGroups} onClick={()=>update('staff',{...content.staff,groups:[...content.staff.groups,{id:createId(),title:'New group',role:'Staff',color:'#48BCEE',members:[]}]})}/>
                </Group>
            </>}
        </div>:path==='/faq'&&addonConfig.addons.faq?<FaqEditor config={addonConfig.faq} update={v=>updateAddon('faq',v)}/>:path?.startsWith('/news')&&addonConfig.addons.news?<NewsEditor config={addonConfig.news} update={v=>updateAddon('news',v)} goTo={goTo}/>:<Group title={pages.find(page=>page.path===path)?.label??'Preview'}>
            <p className={styles.description}>{path?.startsWith('/store')?'Select a website page above to edit its content.':'Select an enabled page to edit its content.'}</p>
        </Group>}
    </>;
}
