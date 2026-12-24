import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cmsEnvironment, allowedAdminOrigin } from '../src/lib/cms/env.ts';
const sql = fs.readFileSync(new URL('../supabase/setup.sql', import.meta.url), 'utf8');
const theme = JSON.parse(fs.readFileSync(new URL('../src/data/theme.json', import.meta.url), 'utf8'));
assert.equal(theme.colors.primary, '#48BCEE');
assert.ok(sql.includes(JSON.stringify(theme)));
for (const table of ['ather_admins','ather_settings','ather_news']) {
    assert.ok(sql.includes('alter table public.' + table + ' enable row level security'));
}
assert.match(sql, /grant select on public\.ather_admins to authenticated;/);
assert.doesNotMatch(sql, /grant (all|insert|update|delete)[^;]*ather_admins to authenticated/);
assert.match(sql, /on conflict \(key\) do nothing/);
assert.match(sql, /published and published_at <= current_date/);
assert.match(sql, /REPLACE_WITH_YOUR_ADMIN_EMAIL/);
process.env.NEXT_PUBLIC_SUPABASE_URL='https://test.supabase.co';
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='sb_publishable_test';
assert.ok(cmsEnvironment());
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='sb_secret_test';
assert.equal(cmsEnvironment(), null);
const key = (role)=>'header.' + Buffer.from(JSON.stringify({role})).toString('base64url') + '.signature';
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=key('service_role');
assert.equal(cmsEnvironment(), null);
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=key('anon');
assert.ok(cmsEnvironment());
process.env.NEXT_PUBLIC_SUPABASE_URL='http://example.com';
assert.equal(cmsEnvironment(), null);
process.env.NEXT_PUBLIC_SITE_URL='https://ather.example';
const post = (origin)=>new Request('https://ather.example/api/admin/login',{method:'POST',headers:origin?{origin}:{}});
assert.equal(allowedAdminOrigin(post('https://ather.example')),true);
assert.equal(allowedAdminOrigin(post('https://evil.example')),false);
assert.equal(allowedAdminOrigin(post()),false);
console.log('PASS: installer structure, Arctic V2 seed, key validation and same-origin admin requests.');

const { isPreviewPath, previewHref, isCmsPreview, PREVIEW_DEVICES } = await import('../src/lib/cms/preview.ts');
for (const path of ['/', '/rules', '/vote', '/staff', '/news', '/news/welcome', '/faq', '/store', '/store/ranks']) assert.equal(isPreviewPath(path), true, path);
for (const path of ['//evil.example', 'https://evil.example', '/admin', '/api/tebex/basket', '/complete', '/auth/tebex/complete', '/store/../admin', '/store/a%2fadmin']) assert.equal(isPreviewPath(path), false, path);
assert.equal(previewHref('/store/ranks'), '/store/ranks?atherPreview=1');
assert.equal(previewHref('/admin'), '/?atherPreview=1');
assert.equal(isCmsPreview(), false);
assert.deepEqual(Object.values(PREVIEW_DEVICES).map(device => device.width), [1440,768,390]);
const editor = fs.readFileSync(new URL('../src/app/admin/EditorWorkspace.tsx', import.meta.url), 'utf8');
const admin = fs.readFileSync(new URL('../src/app/admin/page.tsx', import.meta.url), 'utf8');
assert.match(admin, /access\?\.status === 'authorized' && databaseReady/);
assert.match(editor, /sandbox="allow-same-origin allow-scripts"/);
assert.match(editor, /CMS_PREVIEW_UPDATE/);
assert.match(editor, /\/api\/admin\/settings/);
assert.doesNotMatch(editor, /from\('ather_settings'\)/);
console.log('PASS: safe preview routes, viewport dimensions, authenticated shell and server-side saving.');
const {validateConfigDraft,pickEditable,normalizeSettings,normalizeColors,sameDraft,validAuthenticationSettings}=await import('../src/lib/cms/config-schema.ts');
const settings=JSON.parse(fs.readFileSync(new URL('../src/data/settings.json',import.meta.url),'utf8'));
const draft={settings:pickEditable(settings),colors:theme.colors};
assert.ok(validateConfigDraft(draft).ok);
assert.ok(sameDraft(draft,validateConfigDraft(draft).draft));
for (const [key,value] of [['siteName',''],['logo','javascript:alert(1)'],['favicon','//other.example/icon.png'],['discordUrl','/relative'],['serverIp','https://wrong.example'],['geyserPrefix','bad prefix'],['minecraftMode','fivem'],['heroImageOpacity',1.5],['heroImagePosition','left']]) {
  assert.equal(validateConfigDraft({...draft,settings:{...draft.settings,[key]:value}}).ok,false,key);
}
assert.equal(validateConfigDraft({...draft,colors:{...draft.colors,primary:'red; color:blue'}}).ok,false);
const malicious={...draft,settings:{...draft.settings,siteName:' Updated ',showVoteLink:false,unknown:'ignored'},colors:{...draft.colors,primary:'#aabbcc',injected:'red'}};
const valid=validateConfigDraft(malicious);
assert.ok(valid.ok);
assert.equal(valid.draft.settings.siteName,'Updated');
assert.equal(valid.draft.colors.primary,'#AABBCC');
assert.equal(valid.draft.settings.showVoteLink,undefined);
assert.equal(valid.draft.colors.injected,undefined);
assert.equal(normalizeSettings({siteName:'Saved',minecraftMode:'java',showVoteLink:false},settings).siteName,'Saved');
assert.equal(normalizeSettings({logo:'javascript:alert(1)'},settings).logo,settings.logo);
assert.equal(normalizeColors({primary:'#aaBBcc',surface:'red'},theme.colors).primary,'#AABBCC');
assert.equal(normalizeColors({primary:'#aaBBcc',surface:'red'},theme.colors).surface,theme.colors.surface);
assert.ok(validAuthenticationSettings(settings));
assert.equal(validAuthenticationSettings({minecraftMode:'fivem',geyserPrefix:'.'}),false);
const endpoint=fs.readFileSync(new URL('../src/app/api/admin/settings/route.ts',import.meta.url),'utf8');
assert.match(endpoint,/allowedAdminOrigin/);
assert.match(endpoint,/getAdminAccess/);
assert.match(endpoint,/validateWorkspaceDraft/);
assert.match(endpoint,/\.upsert\(writes/);
assert.match(endpoint,/\.\.\.rows.settings,\.\.\.\(changed.has\('settings'\)\?draft.settings/);
const presets=JSON.parse(fs.readFileSync(new URL('../src/data/theme-presets.json',import.meta.url),'utf8'));
assert.equal(Object.keys(presets).length,9);
for(const preset of Object.values(presets))assert.ok(validateConfigDraft({settings:draft.settings,colors:preset.colors}).ok);
console.log('PASS: validated field allowlist, unsafe URL rejection, nine full palettes, safe defaults, authenticated atomic save structure.');

const {validatePageContent,normalizePageContent}=await import('../src/lib/cms/page-schema.ts');
const json=name=>JSON.parse(fs.readFileSync(new URL('../src/data/'+name+'.json',import.meta.url),'utf8'));
const pages={home:json('home'),rules:json('rules'),vote:json('vote'),staff:json('staff'),navigation:{homeLabel:'Home',rulesLabel:'Rules',voteLabel:'Vote',staffLabel:'Staff',rules:true,vote:true,staff:true}};
assert.ok(validatePageContent(pages).ok);
assert.equal(pages.vote.voteLinks.length,6);
const legacyStaff={...pages.staff,groups:pages.staff.groups.map(({id,...g})=>g)};
const legacy=normalizePageContent({staff:legacyStaff,vote:{voteLinks:[],rewardDescription:'Custom description'},navigation:{staff:false}},pages);
assert.equal(legacy.staff.groups[0].id,'staff-1');
assert.equal(legacy.vote.voteLinks.length,6);
assert.equal(legacy.vote.rewardDescription,'Custom description');
assert.equal(legacy.navigation.staff,false);
assert.equal(normalizePageContent({vote:{...pages.vote,voteLinks:[]}},pages).vote.voteLinks.length,0);
for(const bad of ['javascript:alert(1)','//example.com','https://user:pass@example.com','not-url']) {
 const invalid={...pages,vote:{...pages.vote,voteLinks:[{id:'v1',siteName:'Test',url:bad}]}};
 assert.equal(validatePageContent(invalid).ok,false,bad);
}
assert.equal(validatePageContent({...pages,staff:{...pages.staff,groups:[{id:'g',title:'Group',role:'Admin',color:'red',members:['Test']} ]}}).ok,false);
assert.equal(validatePageContent({...pages,rules:{...pages.rules,categories:[pages.rules.categories[0],pages.rules.categories[0]]}}).ok,false);
assert.equal(validatePageContent({...pages,navigation:{...pages.navigation,staff:'false'}}).ok,false);
assert.equal(normalizePageContent({staff:{groups:'bad'},home:{title:'Edited'}},pages).home.title,'Edited');
assert.match(endpoint,/changed.has\('settings'\)/);
assert.match(endpoint,/changed.has\(key\)/);
assert.match(editor,/dirtyKeys\(saved,draft\)/);
console.log('PASS: legacy page seeds, explicit empty lists, navigation flags, validation, unique IDs, safe URLs, changed-row saves.');

const {validateStoreContent,normalizeStoreContent,selectFeatured}=await import('../src/lib/cms/store-schema.ts');
const baseStore={
 options:{showFeaturedPackages:true,featuredTitle:'Featured packages',featuredLimit:4,featuredPackageIds:[],categoryIcons:{},showStoreDescription:true,showTopCustomers:true,showRecentPayments:true,recentPaymentsLimit:12,showCommunityGoal:true,showGiftCardInput:true,showCreatorCodeInput:true,showCouponInput:true},
 announcement:json('announcement'),gifting:json('gifting')
};
assert.equal(validateStoreContent(baseStore).ok,true);
const stores=normalizeStoreContent({featuredPackageIds:[3,1],categoryIcons:{'2':'/images/ranks.webp'},showRecentPayments:false,featuredLimit:0},{enabled:true,title:'Announcement',button:null},{enabled:false},baseStore);
assert.deepEqual(stores.options.featuredPackageIds,[3,1]);
assert.equal(stores.options.categoryIcons['2'],'/images/ranks.webp');
assert.equal(stores.options.showRecentPayments,false);
assert.equal(stores.options.featuredLimit,4);
assert.equal(stores.announcement.enabled,true);
assert.equal(stores.announcement.button.enabled,false);
assert.equal(stores.gifting.enabled,false);
const sample=[{id:1},{id:2},{id:3},{id:1,name:'new'},{id:0}];
assert.deepEqual(selectFeatured(sample,{featuredPackageIds:[3,999,1],featuredLimit:1}).map(item=>item.id),[3,1]);
assert.deepEqual(selectFeatured(sample,{featuredPackageIds:[],featuredLimit:2}).map(item=>item.id),[1,2]);
for(const patch of [{featuredPackageIds:[1,1]},{featuredPackageIds:[0]},{featuredLimit:25},{recentPaymentsLimit:0},{categoryIcons:{'0':'/icon.png'}},{categoryIcons:{'1':'javascript:alert(1)'}},{categoryIcons:{'1':'//example.com/icon.png'}},{showGiftCardInput:'false'}]){
 assert.equal(validateStoreContent({...baseStore,options:{...baseStore.options,...patch}}).ok,false,JSON.stringify(patch));
}
for(const patch of [{enabled:true,title:''},{endsAt:'tomorrow'},{endsAt:'2027-01-01T00:00'},{enabled:true,button:{enabled:true,text:'',href:'/store'}},{button:{enabled:false,text:'Go',href:'javascript:alert(1)'}}]){
 assert.equal(validateStoreContent({...baseStore,announcement:{...baseStore.announcement,...patch}}).ok,false,JSON.stringify(patch));
}
const timed=validateStoreContent({...baseStore,announcement:{...baseStore.announcement,enabled:true,endsAt:'2027-01-01T00:00:00+05:00'}});
assert.equal(timed.store.announcement.endsAt,'2026-12-31T19:00:00.000Z');
assert.match(endpoint,/changed.has\('store'\)/);
assert.match(endpoint,/draft.store.options/);
assert.match(endpoint,/\['announcement','gifting'\]/);
const giftRoute=fs.readFileSync(new URL('../src/app/api/tebex/basket/gift/route.ts',import.meta.url),'utf8');
assert.match(giftRoute,/published.store.gifting.enabled/);
assert.doesNotMatch(giftRoute,/data\/gifting.json/);
console.log('PASS: store validation, legacy settings, selective store publishing, actual featured order/limit, announcement URLs and UTC timing, server-side gifting toggle.');

const addonSchema=fs.readFileSync(new URL('../src/lib/cms/addon-schema.ts',import.meta.url),'utf8');
assert.match(addonSchema,/ADDON_KEYS=\['addons','faq','news','ranksTable'\]/);
assert.match(addonSchema,/validRankCategory/);
assert.match(endpoint,/for\(const key of ADDON_KEYS\)if\(changed.has\(key\)\)/);
const uploadRoute=fs.readFileSync(new URL('../src/app/api/admin/media/route.ts',import.meta.url),'utf8');
assert.match(uploadRoute,/allowedAdminOrigin\(req\)/);
assert.match(uploadRoute,/getAdminAccess\(client\)/);
assert.match(uploadRoute,/crypto.randomUUID\(\)/);
assert.match(uploadRoute,/storage.from\('ather-media'\)/);
assert.match(uploadRoute,/upsert:false/);
const newsRoute=fs.readFileSync(new URL('../src/app/api/admin/news/route.ts',import.meta.url),'utf8');
assert.match(newsRoute,/getAdminAccess\(c\)/);
assert.match(newsRoute,/allowedAdminOrigin\(req\)/);
const addonAccess=fs.readFileSync(new URL('../src/lib/cms/addon-access.ts',import.meta.url),'utf8');
assert.match(addonAccess,/getAdminAccess\(client\)/);
assert.match(addonAccess,/notFound\(\)/);
assert.doesNotMatch(fs.readFileSync(new URL('../src/app/admin/editor-data.ts',import.meta.url),'utf8'),/id: 'media'/);
console.log('PASS: addon changed-row saves, protected upload and article routes, verified preview authorization, no media manager.');

const editorData07=fs.readFileSync(new URL('../src/app/admin/editor-data.ts',import.meta.url),'utf8');
for(const id of ['general','appearance','layout','pages','store','widgets','announcements','checkout','addons'])assert.ok(editorData07.includes("id: '"+id+"'"));
const editor07=fs.readFileSync(new URL('../src/app/admin/EditorWorkspace.tsx',import.meta.url),'utf8');
assert.doesNotMatch(editor07,/Unsaved website preview|Published website|<select/);
assert.match(editor07,/setEditorPage\(next\)/);
assert.match(editor07,/setStoreView\(next\)/);
assert.match(editor07,/Resize settings panel/);
const addon07=fs.readFileSync(new URL('../src/app/admin/AddonEditor.tsx',import.meta.url),'utf8');
assert.match(addon07,/openRanks\(\)/);
assert.doesNotMatch(addon07,/setEditing/);
for(const file of ['AddonEditor','EditorPanel','StoreEditor'])assert.doesNotMatch(fs.readFileSync(new URL('../src/app/admin/'+file+'.tsx',import.meta.url),'utf8'),/<select/);
console.log('PASS: nine CMS sections, dedicated addon destinations, independent preview, resizable panel, custom selection controls.');

const {validRankCategory,rankValueKind}=await import('../src/lib/cms/rank-schema.ts');
const legacyRank={packageIds:[1,2],features:[{label:'Homes',values:{'1':'4','2':'9'}}]};
assert.equal(validRankCategory(legacyRank),true);
for(const layout of [undefined,'r01','r02','r03','r04'])assert.equal(validRankCategory({...legacyRank,layout,highlightPackageId:2,highlightLabel:'Popular',features:[{...legacyRank.features[0],description:'Saved homes',group:'Survival'}]}),true);
for(const patch of [{highlightPackageId:3},{highlightLabel:'x'.repeat(49)},{packageIds:[1,1]},{features:[{label:'Homes',description:8,values:{'1':'4'}}]},{features:[{label:'Homes',group:'x'.repeat(81),values:{'1':'4'}}]}])assert.equal(validRankCategory({...legacyRank,...patch}),false);
assert.deepEqual([' YES ','No','4','Unlimited',''].map(rankValueKind),['yes','no','text','text','empty']);
console.log('PASS: native comparison with legacy layout tolerance, highlight validation, feature info/group fields and boolean rendering.');

const rankFile=new URL('../addons/rank-table/RankComparison.tsx',import.meta.url);
const rankView=fs.existsSync(rankFile)?fs.readFileSync(rankFile,'utf8'):null;
const productView=fs.readFileSync(new URL('../src/components/store/ProductCard.tsx',import.meta.url),'utf8');
if(rankView)assert.doesNotMatch(rankView,/data-rank-layout|RANK_LAYOUTS|Details for /);
assert.doesNotMatch(productView,/ather-product-info|FaInfoCircle/);
assert.doesNotMatch(addon07,/rankDesigns|RANK_LAYOUTS|Table design/);
if(rankView)assert.match(rankView,/ather-rank-details/);
assert.match(productView,/ather-product-details/);
const {themeColorScheme}=await import('../src/lib/theme-contrast.ts');
assert.equal(themeColorScheme('#F1F5F9'),'light');
assert.equal(themeColorScheme('#101215'),'dark');
console.log('PASS: one native rank design, no redundant package info icons, adaptive native color scheme.');
const {heroThemeVariables}=await import('../src/lib/theme-contrast.ts');
const lightHero=heroThemeVariables('#F1F5F9'),darkHero=heroThemeVariables('#101215');
assert.equal(lightHero['--ather-hero-base'],'var(--ather-bg)');
assert.equal(lightHero['--ather-hero-ink'],'#172033');
assert.match(lightHero['--ather-hero-scrim'],/var\(--ather-bg\) 100%/);
assert.equal(darkHero['--ather-hero-ink'],'#F8FAFC');
assert.equal(darkHero['--ather-hero-fade-opacity'],'1');
assert.doesNotMatch(lightHero['--ather-hero-scrim'],/rgb\(4 9 15/);
console.log('PASS: palette-aware hero tokens with light foreground contrast and a continuous page-color blend.');
const {brandForeground}=await import('../src/lib/theme-contrast.ts');
assert.equal(brandForeground('#48BCEE'),'#101215');
assert.equal(brandForeground('#46566D'),'#FFFFFF');
assert.equal(brandForeground('#FFFFFF'),'#101215');
assert.equal(brandForeground('#111111'),'#FFFFFF');
console.log('PASS: player card brand contrast for light and dark accents.');

assert.equal(baseStore.announcement.enabled,false);
assert.equal(baseStore.announcement.websiteEnabled,false);
assert.equal(stores.announcement.websiteEnabled,false);
const websiteBanner=validateStoreContent({...baseStore,announcement:{...baseStore.announcement,websiteEnabled:true,enabled:false}});
assert.ok(websiteBanner.ok);
assert.equal(websiteBanner.store.announcement.enabled,false);
assert.equal(websiteBanner.store.announcement.websiteEnabled,true);
assert.equal(validateStoreContent({...baseStore,announcement:{...baseStore.announcement,websiteEnabled:true,title:''}}).ok,false);
assert.equal(validateStoreContent({...baseStore,announcement:{...baseStore.announcement,websiteEnabled:'true'}}).ok,false);
assert.match(editor,/data-preview-collapsed/);
assert.match(editor,/Collapse preview/);
assert.match(editor,/Expand preview/);
console.log('PASS: independent announcement placement, legacy default and collapsible preview controls.');

const rankInstallation=fs.readFileSync(new URL('../src/lib/cms/addon-installation.ts',import.meta.url),'utf8');
assert.match(rankInstallation,/ranksTable:'rank-table'/);
assert.match(addon07,/cards.filter/);
assert.doesNotMatch(addon07,/id==='ranksTable'\|\|installed/);
assert.match(editor07,/addonActive\('ranksTable'/);
const categoryView=fs.readFileSync(new URL('../src/app/(store)/store/[category]/CategoryPageClient.tsx',import.meta.url),'utf8');
assert.match(categoryView,/addonActive\('ranksTable'/);
console.log('PASS: rank installation guards in CMS cards, editor and storefront, independent of saved toggle.');

assert.match(addonSchema,/AddonId='staff'\|'faq'\|'news'\|'ranksTable'/);
assert.match(rankInstallation,/staff:'staff'/);
assert.match(addon07,/id:'staff'/);
assert.match(addonAccess,/addonInstalled\(id\)/);
assert.match(endpoint,/\['staff','faq','news','ranksTable'\]/);
assert.match(editor07,/addonActive\('staff'/);
assert.doesNotMatch(editorData07,/\{ path: '\/staff', label: 'Staff' \}/);
console.log('PASS: optional Staff installation, CMS card, editor/save guards and public route access.');
