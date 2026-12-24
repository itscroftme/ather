'use client';

import { FiCheck, FiCircle, FiLoader, FiArrowLeft, FiChevronRight, FiShoppingBag, FiImage, FiTable } from 'react-icons/fi';
import { sections, type EditorSnapshot, type Section, type StoreView, type ThemeColors } from './editor-data';
import presets from '@/data/theme-presets.json';
import styles from './editor.module.css';
import type { ReactNode } from 'react';
import type { WorkspaceDraft } from '@/lib/cms/workspace-draft';
import type { PageContent } from '@/lib/cms/page-schema';
import AddonEditor,{type UpdateAddon} from './AddonEditor';
import {RankEditor} from '@/generated/rank-table';
import {addonActive} from '@/lib/cms/addon-installation';
import {CmsSelect} from './CmsSelect';
import PageEditor from './PageEditor';
import StoreEditor from './StoreEditor';
import type { StoreContent } from '@/lib/cms/store-schema';
import { Group,TextField,ImageField } from './EditorFields';
import { isHexColor, type EditableSettings } from '@/lib/cms/config-schema';

const colorLabels: Record<keyof ThemeColors, string> = {
    primary: 'Primary', primaryDepth: 'Primary depth', background: 'Background',
    surface: 'Surface', productCard: 'Product card', border: 'Border',
    heading: 'Heading', text: 'Body text', muted: 'Muted text',
};

export function Field({ label, value }: { label: string; value: ReactNode }) {
    return <div className={styles.field}><span>{label}</span><div className={styles.fieldValue}>{value || <span className={styles.muted}>Not configured</span>}</div></div>;
}

export default function EditorPanel({ section, data, goTo, editorPage, storeView, openStore, back, draft, updatePage, updateStore, updateAddon, openPage, updateSetting, setColors, resetDraft, changed, saving, save, error }: {
    section: Section; data: EditorSnapshot; goTo: (path: string, showPreview?:boolean) => void; editorPage:string|null; storeView:StoreView|null;openStore:(view:StoreView)=>void;back:()=>void;
    updateAddon:UpdateAddon; openPage:(path:string)=>void;
    draft: WorkspaceDraft; updateStore:<K extends keyof StoreContent>(key:K,value:StoreContent[K])=>void; updatePage:<K extends keyof PageContent>(key:K,value:PageContent[K])=>void; updateSetting: <K extends keyof EditableSettings>(key:K,value:EditableSettings[K])=>void;
    setColors: (colors: ThemeColors) => void; resetDraft: () => void; changed: boolean; saving:boolean; save:()=>void; error:string;
}) {
    const current = sections.find(item => item.id === section)!;
    const s = {...data.settings,...draft.settings};
    const colors = draft.colors;
    const subTitle=section==='pages'&&editorPage?data.pages.find(p=>p.path===editorPage)?.label:section==='store'&&storeView?({packages:'Featured packages',categories:'Category icons',ranksTable:'Ranks Table'}[storeView]):null;
    const storeLinks=[{id:'packages',label:'Featured packages',icon:FiShoppingBag},{id:'categories',label:'Category icons',icon:FiImage},...(addonActive('ranksTable',draft.addonConfig.addons,data.addons)?[{id:'ranksTable',label:'Ranks Table',icon:FiTable}]:[])] as {id:StoreView;label:string;icon:typeof FiShoppingBag}[];
    const nav=draft.pages.navigation;
    return <aside className={styles.panel} aria-label={current.label + ' settings'}>
        <header className={styles.panelHeader}>
            {subTitle&&<button type="button" className={styles.backLink} onClick={back}><FiArrowLeft/> {current.label}</button>}
            <h1>{subTitle||current.label}</h1>
            {!subTitle&&<p>{current.description}</p>}
        </header>
        <div className={styles.panelScroll} key={section+String(editorPage)+String(storeView)}>
            {section === 'general' && <fieldset className={styles.editFields} disabled={saving}>
                <Group title="Website">
                    <TextField label="Website name" value={s.siteName} maxLength={80} onChange={v=>updateSetting('siteName',v)}/>
                    <TextField label="Website description" value={s.siteDescription} maxLength={1000} multiline onChange={v=>updateSetting('siteDescription',v)}/>
                </Group>
                <Group title="Server">
                    <TextField label="Server address" value={s.serverIp} maxLength={255} placeholder="play.example.net" onChange={v=>updateSetting('serverIp',v)}/>
                    <TextField label="Discord invite" value={s.discordUrl} maxLength={2048} placeholder="https://discord.gg/..." onChange={v=>updateSetting('discordUrl',v)}/>
                    <TextField label="Support URL" value={s.supportUrl} maxLength={2048} placeholder="https://..." onChange={v=>updateSetting('supportUrl',v)}/>
                </Group>
            </fieldset>}
            {section === 'layout' && <fieldset className={styles.editFields} disabled={saving}>
                <Group title="Branding">
                    <ImageField label="Favicon" value={s.favicon} maxLength={2048} placeholder="/ather-icon.svg" onChange={v=>updateSetting('favicon',v)}/>
                    <ImageField label="Website logo" value={s.logo} maxLength={2048} placeholder="/images/logo.webp" onChange={v=>updateSetting('logo',v)}/>
                    <ImageField label="Hero background" value={s.storeHeroBackground} maxLength={2048} placeholder="/images/hero.webp" onChange={v=>updateSetting('storeHeroBackground',v)}/>
                    <CmsSelect label="Background position" value={s.heroImagePosition} options={[{value:'center',label:'Center'},{value:'top',label:'Top'},{value:'bottom',label:'Bottom'}]} onChange={v=>updateSetting('heroImagePosition',v as EditableSettings['heroImagePosition'])}/>
                    <label className={styles.field}><span className={styles.rangeLabel}>Background opacity <strong>{Math.round(s.heroImageOpacity * 100)}%</strong></span><input aria-label="Background opacity" className={styles.range} type="range" min={0} max={100} step={1} value={Math.round(s.heroImageOpacity*100)} onChange={e=>updateSetting('heroImageOpacity',Number(e.target.value)/100)}/></label>
                </Group>
                <Group title="Navigation">
                    {(['home','rules','vote','staff'] as const).filter(id=>id!=='staff'||addonActive('staff',draft.addonConfig.addons,data.addons)).map(id=>{
                        const label=id[0].toUpperCase()+id.slice(1);
                        const key=(id+'Label') as 'homeLabel'|'rulesLabel'|'voteLabel'|'staffLabel';
                        return <div key={id} className={styles.navigationItem}>
                            <TextField label={label+' navigation label'} value={nav[key]} maxLength={24} onChange={value=>updatePage('navigation',{...nav,[key]:value})}/>
                            {id!=='home'&&id!=='staff'&&<label className={styles.toggleRow}><span>Show {label} in navigation</span><input type="checkbox" role="switch" aria-label={'Show '+label+' in navigation'} checked={nav[id]} onChange={e=>updatePage('navigation',{...nav,[id]:e.target.checked})}/></label>}
                        </div>;
                    })}
                    <p className={styles.description}>Enable Staff, FAQ and News in Addons to show their navigation links.</p>
                </Group>
            </fieldset>}
            {section === 'appearance' && <fieldset className={styles.editFields} disabled={saving}>
                <Group title="Color presets">
                    <p className={styles.description}>Choose a palette or customize individual colors.</p>
                    <div className={styles.presetGrid}>
                        {Object.entries(presets).map(([key, preset]) => {
                            const active = Object.keys(preset.colors).every(color => colors[color as keyof ThemeColors].toUpperCase() === preset.colors[color as keyof ThemeColors]);
                            return <button key={key} className={styles.preset} type="button" aria-pressed={active} aria-label={preset.name} onClick={() => setColors(preset.colors)}>
                                <span className={styles.swatches}>{[preset.colors.primary, preset.colors.background, preset.colors.surface, preset.colors.heading].map((color, i) => <span key={i} style={{ backgroundColor: color }}/>)}</span>
                                <span>{preset.name}{active && <FiCheck aria-hidden="true"/>}</span>
                            </button>;
                        })}
                    </div>
                </Group>
                <Group title="Theme colors">
                    {(Object.keys(colorLabels) as (keyof ThemeColors)[]).map(key => <div className={styles.colorEditor} key={key}>
                        <label htmlFor={'cms-color-'+key}>{colorLabels[key]}</label>
                        <div className={styles.colorInput}>
                            <input type="color" aria-label={colorLabels[key]+' color picker'} value={isHexColor(colors[key]) ? colors[key] : '#000000'} onChange={e=>setColors({...colors,[key]:e.target.value.toUpperCase()})}/>
                            <input id={'cms-color-'+key} value={colors[key]} maxLength={7} spellCheck={false} onChange={e=>setColors({...colors,[key]:e.target.value})} aria-invalid={!isHexColor(colors[key])}/>
                        </div>
                    </div>)}
                </Group>
            </fieldset>}
            {section === 'pages' && <fieldset className={styles.editFields} disabled={saving}>
                <PageEditor addonConfig={draft.addonConfig} updateAddon={updateAddon} content={draft.pages} update={updatePage} path={editorPage} goTo={editorPage?goTo:openPage} pages={data.pages}/>
            </fieldset>}
            {section === 'store' && <fieldset className={styles.editFields} disabled={saving}>
                {!storeView?<div className={styles.nativePageList}>{storeLinks.map(({id,label,icon:Icon})=><button key={id} className={styles.pageSelect} type="button" onClick={()=>openStore(id)}><Icon/><span>{label}</span>{id==='ranksTable'&&<small>Addon</small>}<FiChevronRight/></button>)}</div>:storeView==='ranksTable'?(addonActive('ranksTable',draft.addonConfig.addons,data.addons)?<RankEditor config={draft.addonConfig.ranksTable} update={v=>updateAddon('ranksTable',v)} goTo={goTo}/>:null):<StoreEditor store={draft.store} update={updateStore} goTo={goTo} tab={storeView}/>}
            </fieldset>}
            {(section==='widgets'||section==='announcements')&&<fieldset className={styles.editFields} disabled={saving}><StoreEditor store={draft.store} update={updateStore} goTo={goTo} tab={section==='widgets'?'widgets':'announcement'}/></fieldset>}
            {section==='checkout'&&<fieldset className={styles.editFields} disabled={saving}>
                <Group title="Minecraft authentication">
                    <CmsSelect label="Minecraft edition" value={s.minecraftMode} options={[{value:'java',label:'Java Edition'},{value:'bedrock',label:'Bedrock Edition'},{value:'geyser',label:'Java & Bedrock (Geyser)'}]} onChange={v=>updateSetting('minecraftMode',v as EditableSettings['minecraftMode'])}/>
                    {s.minecraftMode === 'geyser' && <TextField label="Geyser prefix" value={s.geyserPrefix} maxLength={16} placeholder="." onChange={v=>updateSetting('geyserPrefix',v)}/>}
                    <p className={styles.description}>Changing sign-in settings may require players to sign in again.</p>
                </Group>
                <StoreEditor store={draft.store} update={updateStore} goTo={goTo} tab="checkout"/>
            </fieldset>}
            {section === 'addons' && <fieldset className={styles.editFields} disabled={saving}><AddonEditor config={draft.addonConfig} update={updateAddon} installed={data.addons} openPage={openPage} openRanks={()=>openStore('ranksTable')}/></fieldset>}
        </div>
        <footer className={styles.panelFooter} aria-live="polite">
            <>
                {error && changed && <p className={styles.validationError} role="alert">{error}</p>}
                <div className={styles.footerActions}>
                    <span className={changed ? styles.draftStatus : styles.readOnly}>{changed ? <><FiCircle/> Unsaved changes</> : <><FiCheck/> All changes saved</>}</span>
                    <button type="button" className={styles.discardButton} disabled={!changed || saving} onClick={resetDraft}>Discard</button>
                    <button type="button" className={styles.saveButton} disabled={!changed || saving || !!error} aria-busy={saving} aria-label="Save changes" onClick={save}>{saving ? <FiLoader className={styles.spin}/> : 'Save changes'}</button>
                </div>
            </>
        </footer>
    </aside>;
}
