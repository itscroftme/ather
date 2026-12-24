'use client';
import type { ReactNode } from 'react';
import styles from './editor.module.css';
export function Group({ title, children }: { title: string; children: ReactNode }) {
    return <section className={styles.group}><h2>{title}</h2>{children}</section>;
}

export function TextField({label,value,onChange,maxLength,multiline=false,placeholder}: {
    label:string;value:string;onChange:(value:string)=>void;maxLength:number;multiline?:boolean;placeholder?:string;
}) {
    return <label className={styles.field}><span>{label}</span>{multiline
        ? <textarea aria-label={label} className={styles.editInput} value={value} maxLength={maxLength} rows={3} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/>
        : <input aria-label={label} className={styles.editInput} value={value} maxLength={maxLength} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/>}
    </label>;
}


import { useRef,useState } from 'react';
import { FiUpload,FiLoader,FiImage,FiTrash2 } from 'react-icons/fi';
import {safeConfigHref} from '@/lib/config-links';
import { useToast } from '@/context/ToastContext';
export function ImageField({label,value,onChange,placeholder}: {label:string;value:string;onChange:(v:string)=>void;placeholder?:string;maxLength?:number}){
 const picker=useRef<HTMLInputElement>(null);
 const [failed,setFailed]=useState('');
 const [busy,setBusy]=useState(false);
 const toast=useToast();
 async function upload(file:File){
  setBusy(true);
  try{
   if(file.size>5*1024*1024)throw new Error('Choose an image under 5 MB.');
   const data=new FormData();data.append('file',file);
   const response=await fetch('/api/admin/media',{method:'POST',body:data});
   const result=await response.json();
   if(!response.ok||typeof result.url!=='string')throw new Error(result.message||'Upload failed.');
   setFailed('');onChange(result.url);toast.success('Image uploaded. Save to apply it.');
  }catch(e){toast.error(e instanceof Error?e.message:'Upload failed.');}finally{setBusy(false);if(picker.current)picker.current.value='';}
 }
 return <div className={styles.imageField}><TextField label={label} value={value} onChange={onChange} placeholder={placeholder} maxLength={2048}/><input ref={picker} type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif,image/avif" onChange={e=>{const f=e.target.files?.[0];if(f)void upload(f);}}/><div className={styles.imageActions}><div className={styles.imageThumb}>{safeConfigHref(value)&&value!==failed?<img src={value} alt="" onError={()=>setFailed(value)}/>:<FiImage/>}</div><button type="button" aria-label={'Upload image for '+label} aria-busy={busy} className={styles.uploadButton} disabled={busy} onClick={()=>picker.current?.click()}>{busy?<FiLoader className={styles.spin}/>:<><FiUpload/> {value.trim()?'Replace image':'Upload image'}</>}</button>{value.trim()&&<button type="button" className={styles.removeAsset} aria-label={'Remove image for '+label} disabled={busy} onClick={()=>{setFailed('');if(picker.current)picker.current.value='';onChange('');toast.success('Image removed. Save to apply it.');}}><FiTrash2/> Remove</button>}</div></div>;
}
