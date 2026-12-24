import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const addonRoot = path.join(root, 'addons');
const app = path.join(root, 'src/app/(website)');
const snapshotRoot = path.join(root, 'src/generated/installed-addons');
const marker = "'use ather generated route';\n";
const generatedRoute = source => source.startsWith(marker) || source.startsWith("'use frost generated route';\n") || source.startsWith('// FROST GENERATED ADDON ROUTE — DO NOT EDIT\n');
const reserved = new Set(['api', 'auth', 'complete', 'rules', 'vote', 'store']);
const routePattern = /^\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*(?:\/\[slug\])?$/;
const isFile = p => fs.existsSync(p) && fs.lstatSync(p).isFile();
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const fail = msg => { throw new Error(`[Ather add-ons] ${msg}`); };
const write = (p, data) => { fs.mkdirSync(path.dirname(p), { recursive: true }); if (!isFile(p) || fs.readFileSync(p, 'utf8') !== data)
    fs.writeFileSync(p, data); };
const generated = new Map();
const links = [];
const seenRoutes = new Set();
const installed = [];
fs.mkdirSync(addonRoot, { recursive: true });
for (const dir of fs.readdirSync(addonRoot, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!dir.isDirectory() || dir.name.startsWith('.'))
        continue;
    const folder = path.join(addonRoot, dir.name);
    const manifest = path.join(folder, 'addon.json');
    if (!isFile(manifest))
        continue;
    const m = read(manifest);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(dir.name) || m.id !== dir.name || m.apiVersion !== 1)
        fail(`Invalid manifest or incompatible API: ${dir.name}`);
    if (m.id==='rank-table') {
        if (m.categoryRenderer!=='ranksTable' || !Array.isArray(m.routes) || m.routes.length || m.navigation!==false || typeof m.enabled!=='boolean')
            fail('Invalid rank-table manifest. Use the current Ather rank-table addon.');
        if (m.enabled) {
            for (const file of ['RankComparison.tsx','RankComparison.module.css','RankEditor.tsx'])
                if (!isFile(path.join(folder,file))) fail('Missing rank-table/'+file);
            installed.push(m.id);
        }
        continue;
    }
    if (['bundles', 'blog'].includes(m.id) || m.categoryRenderer)
        fail(`Retired category add-on ${m.id}. Move its folder outside the Ather project before continuing.`);
    if (m.enabled === false)
        continue;
    if (m.enabled !== true || !Array.isArray(m.routes) || !m.routes.length)
        fail(`Invalid routes/enabled: ${m.id}`);
    if (m.id==='staff' && (m.routes.length!==1 || m.routes[0].path!=='/staff' || m.routes[0].generateMetadata!==true || m.routes[0].metadata || !isFile(path.join(folder,'pages/content.tsx'))))
        fail('Outdated Staff add-on. Install the updated Staff package with CMS support.');
    const paths = new Set();
    for (const r of m.routes) {
        if (typeof r.path !== 'string' || !routePattern.test(r.path) || reserved.has(r.path.split('/')[1]) || r.path === '/store')
            fail(`Reserved or invalid route: ${r.path}`);
        const segment = r.path.split('/')[1];
        if (['news', 'faq', 'staff'].includes(segment) && segment !== m.id)
            fail(`Route belongs to another add-on: ${r.path}`);
        if (seenRoutes.has(r.path))
            fail(`Duplicate route: ${r.path}`);
        if (typeof r.entry !== 'string' || !/^pages\/[a-zA-Z0-9_-]+\.tsx$/.test(r.entry))
            fail(`Invalid entry: ${r.entry}`);
        const entry = path.join(folder, r.entry);
        if (!isFile(entry))
            fail(`Missing entry: ${m.id}/${r.entry}`);
        const dest = path.join(app, r.path.slice(1), 'page.tsx');
        for (const ext of ['.js', '.jsx', '.ts', '.tsx']) {
            if (fs.existsSync(path.join(path.dirname(dest), 'route' + ext)))
                fail(`Route handler collision: ${r.path}`);
            const candidate = path.join(path.dirname(dest), 'page' + ext);
            if (fs.existsSync(candidate) && (candidate !== dest || !isFile(candidate) || !generatedRoute(fs.readFileSync(candidate, 'utf8'))))
                fail(`Route would overwrite existing file: ${r.path}. Run migration first if upgrading.`);
        }
        if (r.path.endsWith('/[slug]') && r.staticParams !== true)
            fail(`Dynamic add-on route requires staticParams: ${r.path}`);
        if (r.metadata && r.generateMetadata)
            fail(`Conflicting metadata: ${r.path}`);
        const rel = path.relative(path.dirname(dest), path.join(snapshotRoot, m.id, r.entry)).split(path.sep).join('/').replace(/\.tsx$/, '');
        const names = ['default as Page'];
        if (r.metadata)
            names.push('metadata as pageMetadata');
        if (r.generateMetadata)
            names.push('generateMetadata as getMetadata');
        if (r.staticParams)
            names.push('generateStaticParams as getStaticParams');
        generated.set(dest, marker + `import { ${names.join(', ')} } from ${JSON.stringify(rel)};\nexport default Page;\n` + (r.metadata ? 'export const metadata = pageMetadata;\n' : '') + (r.generateMetadata ? 'export const generateMetadata = getMetadata;\n' : '') + (r.staticParams ? 'export const generateStaticParams = getStaticParams;\nexport const dynamicParams = '+(r.dynamicParams===true?'true':'false')+';\n' : ''));
        seenRoutes.add(r.path);
        paths.add(r.path);
    }
    if (m.navigation !== false && m.navigation != null) {
        if (typeof m.navigation.label !== 'string' || !m.navigation.label.trim() || m.navigation.label.length > 40 || !paths.has(m.navigation.href) || m.navigation.href.includes('['))
            fail(`Invalid navigation: ${m.id}`);
        links.push({ id: m.id, label: m.navigation.label.trim(), href: m.navigation.href });
    }
    installed.push(m.id);
}
function clean(dir) { if (!fs.existsSync(dir)) return; for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
        clean(p);
    }
    else if (e.name === 'page.tsx' && isFile(p) && generatedRoute(fs.readFileSync(p, 'utf8')) && !generated.has(p))
        fs.unlinkSync(p);
} }
// All validation has completed. Stage a complete copy before replacing the previous snapshot.
const stage = fs.mkdtempSync(path.join(root, '.ather-stage-'));
try {
    for (const id of installed) {
        fs.cpSync(path.join(addonRoot,id),path.join(stage,id),{recursive:true,filter:source=>{
            if (['node_modules','.git','.next'].includes(path.basename(source))) return false;
            if (fs.lstatSync(source).isSymbolicLink()) fail('Symlink in addon '+id);
            return true;
        }});
        // Older News releases resolve bundled markdown from the removable source folder.
        // Preserve that release's behavior against the installed snapshot instead.
        if(id==='news'){
            const posts=path.join(stage,id,'posts.ts');
            if(isFile(posts))fs.writeFileSync(posts,fs.readFileSync(posts,'utf8').replaceAll("'addons', 'news', 'content'","'src', 'generated', 'installed-addons', 'news', 'content'"));
        }
    }
    fs.mkdirSync(path.dirname(snapshotRoot),{recursive:true});
    fs.rmSync(snapshotRoot,{recursive:true,force:true});
    fs.renameSync(stage,snapshotRoot);
} finally {
    fs.rmSync(stage,{recursive:true,force:true});
}
clean(app);
clean(path.join(root, 'src/app/(store)'));
for (const [dest, source] of generated)
    write(dest, source);
write(path.join(root, 'src/generated/addons.ts'), `export type AddonLink = { id: string; label: string; href: string };\nexport const addonLinks: AddonLink[] = ${JSON.stringify(links, null, 2)};\nexport const installedAddonIds: string[] = ${JSON.stringify(installed)};\n`);
write(path.join(root, 'src/generated/rank-table.ts'), installed.includes('rank-table')
    ? "export { RankComparison } from './installed-addons/rank-table/RankComparison';\nexport { RankEditor } from './installed-addons/rank-table/RankEditor';\n"
    : "import type { ComponentType } from 'react';\nimport type { AddonConfig, RankCategory } from '../lib/cms/addon-schema';\nimport type { StoreProduct } from '../components/store/ProductModal';\nexport const RankComparison: ComponentType<{config:RankCategory;products:StoreProduct[]}> = () => null;\nexport const RankEditor: ComponentType<{config:AddonConfig['ranksTable'];update:(v:AddonConfig['ranksTable'])=>void;goTo:(path:string,showPreview?:boolean)=>void}> = () => null;\n");
const newsEnabled = installed.includes('news') && links.some(link => link.id === 'news' && link.href === '/news') && isFile(path.join(addonRoot, 'news/posts.ts'));
write(path.join(root, 'src/generated/news.ts'), newsEnabled ? "import 'server-only';\nexport { getLatestNews } from './installed-addons/news/posts';\nexport const newsEnabled: boolean = true;\n" : "export const newsEnabled: boolean = false;\nexport function getLatestNews(): { slug: string; title: string; date: string; dateLabel: string }[] { return []; }\n");
console.log(`[Ather add-ons] ${installed.length ? installed.join(', ') : 'Core only'} — ${generated.size} routes`);
