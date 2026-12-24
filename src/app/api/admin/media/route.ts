import { NextResponse } from 'next/server';
import { allowedAdminOrigin } from '@/lib/cms/env';
import { createCmsServerClient,getAdminAccess } from '@/lib/cms/server';
const max=5*1024*1024;
function reply(body:object,status=200){return NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});}
export async function POST(req:Request){
 if(!allowedAdminOrigin(req))return reply({message:'Request not allowed.'},403);
 const client=await createCmsServerClient();
 const access=client?await getAdminAccess(client):null;
 if(!client||access?.status!=='authorized'||access.readOnly)return reply({message:'Administrator access required.'},403);
 if(Number(req.headers.get('content-length'))>max+65536)return reply({message:'Image must be smaller than 5 MB.'},413);
 let file:FormDataEntryValue|null;
 try{file=(await req.formData()).get('file');}catch{return reply({message:'Invalid image upload.'},400);}
 if(!(file instanceof File)||file.size<12||file.size>max)return reply({message:'Choose an image under 5 MB.'},400);
 const bytes=new Uint8Array(await file.arrayBuffer());
 const ascii=(from:number,to:number)=>String.fromCharCode(...bytes.slice(from,to));
 const kind=bytes[0]===137&&ascii(1,4)==='PNG'&&bytes[4]===13&&bytes[5]===10&&bytes[6]===26&&bytes[7]===10?'png':bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'jpeg':ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'?'webp':['GIF87a','GIF89a'].includes(ascii(0,6))?'gif':ascii(4,8)==='ftyp'&&['avif','avis'].includes(ascii(8,12))?'avif':null;
 if(!kind||file.type!=='image/'+kind)return reply({message:'Choose a PNG, JPEG, WebP, GIF or AVIF image.'},400);
 const path=crypto.randomUUID()+'.'+kind;
 const bucket=client.storage.from('ather-media');
 const {error}=await bucket.upload(path,bytes,{contentType:'image/'+kind,upsert:false,cacheControl:'86400'});
 if(error)return reply({message:'Upload failed. Check Supabase storage setup.'},503);
 return reply({url:bucket.getPublicUrl(path).data.publicUrl});
}
