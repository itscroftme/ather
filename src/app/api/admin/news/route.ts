import {addonInstalled} from '@/lib/cms/addon-installation';
import { NextResponse } from 'next/server';
import { createCmsServerClient,getAdminAccess } from '@/lib/cms/server';
import { allowedAdminOrigin } from '@/lib/cms/env';
import { parseNews,validNewsSlug } from '@/lib/cms/news-schema';
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
async function authorized(write=false){if(!addonInstalled('news'))return null;const c=await createCmsServerClient();const access=c?await getAdminAccess(c):null;return c&&access?.status==='authorized'&&(!write||!access.readOnly)?c:null;}
export async function GET(){
 const c=await authorized();if(!c)return reply({message:'Administrator access required.'},403);
 const {data,error}=await c.from('ather_news').select('*').order('published_at',{ascending:false}).order('slug').limit(200);
 return error?reply({message:'Unable to load news.'},503):reply({articles:data});
}
async function write(req:Request,create:boolean){
 if(!allowedAdminOrigin(req))return reply({message:'Request not allowed.'},403);
 const c=await authorized(true);if(!c)return reply({message:'Administrator access required.'},403);
 let article;try{const raw=await req.text();if(raw.length>150000)return reply({message:'Article too large.'},413);article=parseNews(JSON.parse(raw));}catch{return reply({message:'Invalid article.'},400);}
 if(!article)return reply({message:'Check the title, slug, date, image and content.'},400);
 const {data,error}=await (create?c.from('ather_news').insert(article):c.from('ather_news').update(article).eq('slug',article.slug)).select().single();
 return error?reply({message:error.code==='23505'?'This article slug already exists.':'Unable to save article.'},error.code==='23505'?409:503):reply({article:data});
}
export async function POST(req:Request){return write(req,true);}
export async function PUT(req:Request){return write(req,false);}
export async function DELETE(req:Request){
 if(!allowedAdminOrigin(req))return reply({message:'Request not allowed.'},403);
 const c=await authorized(true);if(!c)return reply({message:'Administrator access required.'},403);
 const slug=new URL(req.url).searchParams.get('slug');if(!validNewsSlug(slug))return reply({message:'Invalid article slug.'},400);
 const {error}=await c.from('ather_news').delete().eq('slug',slug);
 return error?reply({message:'Unable to delete article.'},503):reply({deleted:true});
}
