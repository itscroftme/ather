// The live Next.js compiler only imports an installed snapshot, never removable addon sources.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const addons=path.join(root,'addons');
const next=path.join(root,'node_modules/next/dist/bin/next');
const windows=process.platform==='win32';
const interval=700, settle=1400;
let server, stopping=false, busy=false, timer, pending='', pendingSince=0;
function signature(){
    const hash=createHash('sha256');
    function walk(dir){
        for(const e of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
            if(['node_modules','.git','.next'].includes(e.name)||e.name.startsWith('.'))continue;
            const file=path.join(dir,e.name);
            hash.update(path.relative(addons,file));hash.update('\0');
            if(e.isDirectory())walk(file);
            else if(e.isFile())hash.update(fs.readFileSync(file));
        }
    }
    try{if(fs.existsSync(addons))walk(addons);return hash.digest('hex');}catch{return null;}
}
function start(){
    if(stopping)return;
    server=spawn(process.execPath,[next,'dev',...process.argv.slice(2)],{cwd:root,stdio:'inherit',detached:!windows});
    const current=server;
    current.on('error',err=>{console.error('[Ather dev]',err.message);if(!stopping&&!busy){clearInterval(timer);process.exitCode=1;}});
    current.on('exit',(code,signal)=>{if(server===current&&!stopping&&!busy){clearInterval(timer);process.exitCode=code??(signal?1:0);}});
}
async function stop(){
    const child=server;server=undefined;
    if(!child||child.exitCode!==null||child.signalCode!==null)return;
    await new Promise(resolve=>{
        let timeout;
        child.once('exit',()=>{clearTimeout(timeout);resolve();});
        const terminate=force=>{
            try{if(windows)spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore'});else process.kill(-child.pid,force?'SIGKILL':'SIGTERM');}catch{}
        };
        timeout=setTimeout(()=>terminate(true),5000);
        terminate(false);
    });
}
let applied=signature();
start();
timer=setInterval(async()=>{
    if(stopping||busy)return;
    const current=signature();
    if(!current||current===applied){pending='';return;}
    if(current!==pending){pending=current;pendingSince=Date.now();return;}
    if(Date.now()-pendingSince<settle)return;
    busy=true;
    console.log('[Ather dev] Addon folders changed. Restarting safely...');
    try{
        await stop();
        if(stopping)return;
        const result=spawnSync(process.execPath,[path.join(root,'scripts/sync-addons.mjs')],{cwd:root,stdio:'inherit'});
        if(result.status!==0)console.error('[Ather dev] Invalid addon update. Retaining the previous validated snapshot. Correct the addon files to retry.');
        // Mark this version observed even if rejected; a future edit triggers another attempt.
        applied=current;
        pending='';
        start();
    }finally{busy=false;}
},interval);
async function shutdown(){
    if(stopping)return;stopping=true;clearInterval(timer);await stop();process.exitCode=0;
}
process.on('SIGINT',shutdown);
process.on('SIGTERM',shutdown);
