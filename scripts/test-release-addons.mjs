import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ather-release-test-'));
const ids = ['staff','news', 'faq','rank-table'];
const available = ids.filter(id => fs.existsSync(path.join(root, 'addons', id, 'addon.json')));
const routes = { staff: ['staff/page.tsx'], news: ['news/page.tsx', 'news/[slug]/page.tsx'], faq: ['faq/page.tsx'], 'rank-table': [] };
try {
    fs.mkdirSync(path.join(temp, 'scripts'), { recursive: true });
    fs.mkdirSync(path.join(temp, 'src/app/(website)'), { recursive: true });
    fs.mkdirSync(path.join(temp, 'addons'), { recursive: true });
    fs.copyFileSync(path.join(root, 'scripts/sync-addons.mjs'), path.join(temp, 'scripts/sync-addons.mjs'));
    const run = () => spawnSync(process.execPath, [path.join(temp, 'scripts/sync-addons.mjs')], { encoding: 'utf8' });
    const ok = () => { const res = run(); assert.equal(res.status, 0, res.stderr); };
    const routePath = route => path.join(temp, 'src/app/(website)', route);
    const verify = installed => {
        const registry = fs.readFileSync(path.join(temp, 'src/generated/addons.ts'), 'utf8');
        const rank=fs.readFileSync(path.join(temp,'src/generated/rank-table.ts'),'utf8');
        assert.equal(rank.includes('addons/rank-table/RankEditor'),installed.includes('rank-table'));
        assert.equal(rank.includes('addons/rank-table/RankComparison'),installed.includes('rank-table'));
        const news = fs.readFileSync(path.join(temp, 'src/generated/news.ts'), 'utf8');
        assert.equal(news.includes('newsEnabled: boolean = true'), installed.includes('news'));
        assert.equal(news.includes('addons/news/posts'), installed.includes('news'));
        for (const id of ids) {
            assert.equal(fs.existsSync(path.join(temp,'src/generated/installed-addons',id,'addon.json')),installed.includes(id));
            const match=registry.match(/installedAddonIds: string\[\] = (.*);/);
            assert.equal(JSON.parse(match[1]).includes(id),installed.includes(id));
            assert.equal(registry.includes(`"href": "/${id}"`), id!=='rank-table'&&installed.includes(id));
            for (const route of routes[id]){
                assert.equal(fs.existsSync(routePath(route)),installed.includes(id),route);
                if(installed.includes(id))assert.match(fs.readFileSync(routePath(route),'utf8'),/generated\/installed-addons\//);
            }
        }
    };
    for (let mask = 0; mask < (1 << available.length); mask++) {
        const installed = available.filter((id, i) => mask & (1 << i));
        for (const id of available) {
            const dest = path.join(temp, 'addons', id);
            fs.rmSync(dest, { recursive: true, force: true });
            if (installed.includes(id))
                fs.cpSync(path.join(root, 'addons', id), dest, { recursive: true });
        }
        ok();
        verify(installed);
        ok();
        verify(installed);
    }
    for (const id of available) {
        const manifest = path.join(temp, 'addons', id, 'addon.json');
        const m = JSON.parse(fs.readFileSync(manifest, 'utf8'));
        m.enabled = false;
        fs.writeFileSync(manifest, JSON.stringify(m));
        ok();
        verify(available.filter(x => x !== id));
        m.enabled = true;
        fs.writeFileSync(manifest, JSON.stringify(m));
        ok();
        verify(available);
    }
    // Check the original folder can vanish while the active snapshot remains importable.
    if(available.includes('rank-table')){
        fs.rmSync(path.join(temp,'addons/rank-table'),{recursive:true});
        assert.ok(fs.existsSync(path.join(temp,'src/generated/installed-addons/rank-table/RankComparison.tsx')));
        ok();verify(available.filter(id=>id!=='rank-table'));
    }
    const retired = path.join(temp, 'addons', 'rank-table');
    fs.rmSync(retired,{recursive:true,force:true});
    fs.mkdirSync(retired);
    fs.writeFileSync(path.join(retired, 'addon.json'), JSON.stringify({ id: 'rank-table', enabled: false, apiVersion: 1, routes: [] }));
    assert.notEqual(run().status, 0);
    console.log(`PASS: ${1 << available.length} installed add-on combinations, route cleanup, disabling, idempotence, invalid legacy rank manifest rejection`);
}
finally {
    fs.rmSync(temp, { recursive: true, force: true });
}
