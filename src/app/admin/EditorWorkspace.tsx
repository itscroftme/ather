'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
    FiHome,
    FiMonitor, FiTablet, FiSmartphone, FiRefreshCw, FiExternalLink,
    FiEye, FiSidebar, FiLoader,
} from 'react-icons/fi';
import type { IconType } from 'react-icons';
import { LuSettings, LuPalette, LuPanelsTopLeft, LuFiles, LuStore, LuLayoutGrid, LuBellRing, LuCreditCard, LuPuzzle, LuLogOut, LuPanelRightClose, LuPanelRightOpen } from 'react-icons/lu';
import { CMS_PREVIEW_PARAM, CMS_PREVIEW_READY, CMS_PREVIEW_UPDATE, PREVIEW_DEVICES, isPreviewPath, previewHref } from '@/lib/cms/preview';
import { useToast } from '@/context/ToastContext';
import { sections, type EditorSnapshot, type Section, type StoreView } from './editor-data';
import { pickEditable, type EditableSettings, type ThemeColors } from '@/lib/cms/config-schema';
import { dirtyKeys, validateWorkspaceDraft, type WorkspaceDraft } from '@/lib/cms/workspace-draft';
import {addonActive} from '@/lib/cms/addon-installation';
import type { AddonConfig } from '@/lib/cms/addon-schema';
import type { StoreContent } from '@/lib/cms/store-schema';
import type { PageContent } from '@/lib/cms/page-schema';
import {CmsMark} from './CmsMark';
import EditorPanel from './EditorPanel';
import styles from './editor.module.css';

const sectionIcons: Record<Section, IconType> = {
    general: LuSettings, appearance: LuPalette, layout: LuPanelsTopLeft, pages: LuFiles,
    store: LuStore, widgets: LuLayoutGrid, announcements: LuBellRing, checkout: LuCreditCard, addons: LuPuzzle,
};
type Device = keyof typeof PREVIEW_DEVICES;
const deviceIcons: Record<Device, IconType> = { desktop: FiMonitor, tablet: FiTablet, mobile: FiSmartphone };
export default function EditorWorkspace({ data, accountInitials }: { data: EditorSnapshot; accountInitials: string }) {
    const [section, setSection] = useState<Section>('general');
    const [editorPage,setEditorPage]=useState<string|null>(null);
    const [storeView,setStoreView]=useState<StoreView|null>(null);
    const [panelWidth,setPanelWidth]=useState(440);
    const [path, setPath] = useState('/');
    const [device, setDevice] = useState<Device>('desktop');
    const [saved, setSaved] = useState<WorkspaceDraft>(()=>({settings:pickEditable(data.settings),colors:data.colors,pages:data.content,store:data.store,addonConfig:data.addonConfig}));
    const [draft,setDraft] = useState<WorkspaceDraft>(saved);
    const [saving,setSaving] = useState(false);
    const [revision, setRevision] = useState(0);
    const [loaded, setLoaded] = useState(false);
    const [frameError, setFrameError] = useState(false);
    const [compactView, setCompactView] = useState<'settings' | 'preview'>('settings');
    const [previewCollapsed,setPreviewCollapsed]=useState(false);
    const [stageSize, setStageSize] = useState({ width: 900, height: 700 });
    const [loggingOut, setLoggingOut] = useState(false);
    const frame = useRef<HTMLIFrameElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const cleanup = useRef<(() => void) | null>(null);
    const toast = useToast();
    const changes=dirtyKeys(saved,draft);
    const changed=changes.length>0;
    const validation = validateWorkspaceDraft(draft);
    const validationError = validation.ok ? '' : validation.error;
    const previewDraft = useRef<WorkspaceDraft>(saved);
    const sendPreview = useCallback(() => {
        frame.current?.contentWindow?.postMessage({type:CMS_PREVIEW_UPDATE,draft:previewDraft.current},window.location.origin);
    },[]);
    useEffect(() => {
        const validated = validateWorkspaceDraft(draft);
        if (validated.ok) previewDraft.current = validated.draft;
        sendPreview();
    },[draft,sendPreview]);
    useEffect(() => {
        const ready = (event: MessageEvent) => {
            if (event.origin === window.location.origin && event.source === frame.current?.contentWindow && event.data?.type === CMS_PREVIEW_READY) sendPreview();
        };
        window.addEventListener('message',ready);
        return () => window.removeEventListener('message',ready);
    },[sendPreview]);
    useEffect(() => {
        if (!changed) return;
        const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
        window.addEventListener('beforeunload',warn);
        return () => window.removeEventListener('beforeunload',warn);
    },[changed]);
    const width = PREVIEW_DEVICES[device].width;
    const scale = Math.min(1, Math.max(1, stageSize.width) / width);
    const viewportHeight = Math.max(120, stageSize.height / scale);

    useEffect(() => {
        const element = stage.current;
        if (!element) return;
        const observer = new ResizeObserver(([entry]) => {
            if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
                setStageSize({ width: entry.contentRect.width, height: entry.contentRect.height });
            }
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, []);
    useEffect(() => () => { cleanup.current?.(); }, []);

    const canLeaveNews=()=>window.dispatchEvent(new Event('ather:leave-news',{cancelable:true}));
    const goTo = useCallback((nextPath: string, showPreview=true) => {
        if (!isPreviewPath(nextPath)) return;
        cleanup.current?.();
        cleanup.current = null;
        setLoaded(false); setFrameError(false); setPath(nextPath);
        setRevision(previous => previous + 1);
        if(showPreview){setPreviewCollapsed(false);setCompactView('preview');}
    }, []);

    function selectSection(next:Section){
        if(!canLeaveNews())return;
        setSection(next);setEditorPage(null);setStoreView(null);setCompactView('settings');
        setPreviewCollapsed(['pages','store','addons','checkout'].includes(next));
        if(next==='announcements'){const target=draft.store.announcement.websiteEnabled&&!draft.store.announcement.enabled?'/':'/store';if(path!==target)goTo(target,false);}
        if(['store','widgets','checkout'].includes(next)&&!path.startsWith('/store'))goTo('/store',false);
        if(['general','appearance','layout'].includes(next)&&path!=='/')goTo('/',false);
    }
    function openPage(next:string){if(next==='/staff'&&!addonActive('staff',draft.addonConfig.addons,data.addons))return;if(!canLeaveNews())return;setSection('pages');setEditorPage(next);setStoreView(null);setCompactView('settings');setPreviewCollapsed(next!=='/');goTo(next,false);}
    function openStore(next:StoreView){if(next==='ranksTable'&&!addonActive('ranksTable',draft.addonConfig.addons,data.addons))return;if(!canLeaveNews())return;setSection('store');setStoreView(next);setEditorPage(null);setCompactView('settings');setPreviewCollapsed(next!=='packages');if(!path.startsWith('/store'))goTo('/store',false);}
    function back(){if(!canLeaveNews())return;setEditorPage(null);setStoreView(null);setPreviewCollapsed(true);setCompactView('settings');}
    function resizePanel(e:React.PointerEvent<HTMLDivElement>){
        const start=e.clientX,initial=panelWidth;
        e.currentTarget.setPointerCapture(e.pointerId);
        const el=e.currentTarget;
        const move=(event:PointerEvent)=>setPanelWidth(Math.max(360,Math.min(560,initial+event.clientX-start)));
        const stop=()=>{el.removeEventListener('pointermove',move);el.removeEventListener('lostpointercapture',stop);};
        el.addEventListener('pointermove',move);el.addEventListener('lostpointercapture',stop);
    }
    function onFrameLoad() {
        cleanup.current?.();
        try {
            const doc = frame.current?.contentDocument;
            const href = frame.current?.contentWindow?.location.href;
            if (!doc || !href) throw new Error('Preview unavailable');
            const location = new URL(href);
            if (location.origin !== window.location.origin || !isPreviewPath(location.pathname) || location.searchParams.get(CMS_PREVIEW_PARAM) !== '1') throw new Error('Unexpected preview page');
            // Keep the preview navigable while isolating account/basket/checkout actions.
            const click = (event: MouseEvent) => {
                const target = event.target as Element | null;
                const element = target?.closest?.('a[href],button,input,textarea,select,[role="button"]');
                if (!element) return;
                if (element.matches('a[href]')) {
                    event.preventDefault(); event.stopImmediatePropagation();
                    const url = new URL((element as HTMLAnchorElement).href);
                    if (url.origin === window.location.origin && isPreviewPath(url.pathname)) {
                        if (url.pathname !== path) goTo(url.pathname);
                    }
                    else toast.info('External and transaction links are disabled in the preview.');
                    return;
                }
                if (element.matches('.ather-website-menu-toggle,.ather-category-mobile,.ather-rule-choice,[aria-label="Back to top"],.ather-sidebar-retry,.ather-featured,.ather-product-details,.ather-rank-details,.ather-rank-feature-info,[aria-label="Close product details"]')) return;
                event.preventDefault(); event.stopImmediatePropagation();
                toast.info('Store actions are disabled in the preview.');
            };
            const submit = (event: Event) => { event.preventDefault(); event.stopImmediatePropagation(); };
            sendPreview();
            // Capture both standard and middle-button clicks. Normal scroll, rules
            // tabs, FAQ accordions and safe mobile nav controls continue working.
            doc.addEventListener('click', click, true);
            doc.addEventListener('auxclick', click, true);
            doc.addEventListener('submit', submit, true);
            cleanup.current = () => {
                doc.removeEventListener('click', click, true);
                doc.removeEventListener('auxclick', click, true);
                doc.removeEventListener('submit', submit, true);
            };
            setFrameError(false); setLoaded(true);
        } catch {
            setFrameError(true); setLoaded(true);
        }
    }

    function updateSetting<K extends keyof EditableSettings>(key: K, value: EditableSettings[K]) {
        setDraft(previous => ({...previous,settings:{...previous.settings,[key]:value}}));
    }
    function setColors(colors:ThemeColors) {
        setDraft(previous=>({...previous,colors}));
    }
    function updatePage<K extends keyof PageContent>(key:K,value:PageContent[K]) {
        setDraft(previous=>({...previous,pages:{...previous.pages,[key]:value}}));
    }
    function updateStore<K extends keyof StoreContent>(key:K,value:StoreContent[K]) {
        setDraft(previous=>({...previous,store:{...previous.store,[key]:value}}));
    }
    function updateAddon<K extends keyof AddonConfig>(key:K,value:AddonConfig[K]) {setDraft(p=>({...p,addonConfig:{...p.addonConfig,[key]:value}}));}
    async function save() {
        if (saving || !changed || !validation.ok) return;
        setSaving(true);
        try {
            const response = await fetch('/api/admin/settings',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({draft:validation.draft,changed:changes})});
            const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Unable to save settings.');
            const savedDraft = validateWorkspaceDraft(result.draft);
            if (!savedDraft.ok) throw new Error('Unable to verify the saved configuration.');
            setSaved(savedDraft.draft);
            setDraft(savedDraft.draft);
            toast.success('Settings saved.');
        } catch (error) { toast.error(error instanceof Error ? error.message : 'Unable to save settings.'); }
        finally { setSaving(false); }
    }
    async function logout() {
        if (loggingOut || saving || !canLeaveNews()) return;
        if (changed && !window.confirm('Discard unsaved changes and sign out?')) return;
        setLoggingOut(true);
        try {
            const response = await fetch('/api/admin/logout', { method: 'POST' });
            if (!response.ok) throw new Error();
            setDraft(saved);
            window.location.replace('/admin');
        } catch { toast.error('Unable to sign out. Please try again.'); setLoggingOut(false); }
    }
    const resetDraft = () => {
        const closesNews=editorPage==='/news'&&!saved.addonConfig.addons.news;
        if(closesNews&&!canLeaveNews())return;
        setDraft(saved);
        if((editorPage==='/staff'&&!saved.addonConfig.addons.staff)||(editorPage==='/faq'&&!saved.addonConfig.addons.faq)||closesNews)setEditorPage(null);
        if(storeView==='ranksTable'&&!saved.addonConfig.addons.ranksTable)setStoreView(null);
        if((path==='/staff'&&!saved.addonConfig.addons.staff)||(path.startsWith('/news')&&!saved.addonConfig.addons.news)||(path==='/faq'&&!saved.addonConfig.addons.faq))goTo('/',false);
    };
    const pages=data.pages.filter(page=>page.path==='/staff'?draft.addonConfig.addons.staff:page.path==='/faq'?draft.addonConfig.addons.faq:page.path==='/news'?draft.addonConfig.addons.news:true);


    return <main className={styles.editor} data-compact-view={compactView} data-preview-collapsed={previewCollapsed} style={{'--cms-panel-width':panelWidth+'px'} as React.CSSProperties}>
        <nav className={styles.rail} aria-label="CMS sections">
            <Link className={styles.brand} href="/admin" aria-label="Ather CMS home" onClick={event=>{if(!canLeaveNews()||(changed && !window.confirm('Discard unsaved changes?')))event.preventDefault();}}><CmsMark/></Link>
            <div className={styles.railMain}>
                {sections.map(item => {
                    const Icon = sectionIcons[item.id];
                    return <button key={item.id} type="button" className={styles.railButton} aria-label={item.label} aria-current={section === item.id ? 'page' : undefined} data-tooltip={item.label} onClick={()=>selectSection(item.id)}>
                        <Icon aria-hidden="true"/>
                    </button>;
                })}
            </div>
            <div className={styles.railBottom}>
                <div className={styles.account} role="img" aria-label="Administrator">{accountInitials}</div>
                <button className={styles.railButton+' '+styles.logout} type="button" aria-label="Sign out" data-tooltip="Sign out" onClick={logout} disabled={loggingOut}>{loggingOut ? <FiLoader className={styles.spin}/> : <LuLogOut/>}</button>
            </div>
        </nav>
        <div className={styles.compactSwitch}>
            <button aria-pressed={compactView === 'settings'} onClick={() => setCompactView('settings')}><FiSidebar/> Settings</button>
            <button aria-pressed={compactView === 'preview'} onClick={() => {setPreviewCollapsed(false);setCompactView('preview');}}><FiEye/> Preview</button>
        </div>
        <EditorPanel section={section} data={{...data,pages}} updateAddon={updateAddon} openPage={openPage} openStore={openStore} back={back} goTo={goTo} editorPage={editorPage} storeView={storeView} draft={draft} updatePage={updatePage} updateStore={updateStore} updateSetting={updateSetting} setColors={setColors} resetDraft={resetDraft} changed={changed} saving={saving} save={save} error={validationError}/>
        <div className={styles.resizeHandle} role="separator" aria-label="Resize settings panel" aria-orientation="vertical" aria-valuemin={360} aria-valuemax={560} aria-valuenow={panelWidth} tabIndex={0} onPointerDown={resizePanel} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setPanelWidth(w=>Math.max(360,Math.min(560,w+(e.key==='ArrowRight'?20:-20))));}}}/>
        <button type="button" className={styles.previewDock} aria-label="Expand preview" title="Expand preview" onClick={()=>setPreviewCollapsed(false)}><LuPanelRightOpen/></button>
        <section className={styles.preview} aria-label="Live website preview">
            <header className={styles.toolbar}>
                <button type="button" className={styles.previewHome} onClick={()=>goTo('/')} aria-label="Preview homepage" title="Preview homepage"><FiHome/></button>
                <div className={styles.deviceControl} aria-label="Preview viewport">
                    {(Object.keys(PREVIEW_DEVICES) as Device[]).map(item => {
                        const Icon = deviceIcons[item];
                        return <button key={item} type="button" aria-label={PREVIEW_DEVICES[item].label + ' preview'} title={PREVIEW_DEVICES[item].label} aria-pressed={device === item} onClick={() => setDevice(item)}><Icon aria-hidden="true"/></button>;
                    })}
                </div>
                <div className={styles.toolbarEnd}>
                    <span className={styles.widthLabel}>{width} px</span>
                    <button className={styles.toolButton} type="button" aria-label="Refresh preview" title="Refresh preview" onClick={() => goTo(path)}><FiRefreshCw/></button>
                    <button type="button" className={styles.toolButton} aria-label="Collapse preview" title="Collapse preview" onClick={()=>{setPreviewCollapsed(true);setCompactView('settings');}}><LuPanelRightClose/></button>
                    <a className={styles.toolButton} href={path} target="_blank" rel="noopener noreferrer" aria-label="Open published page" title="Open published page"><FiExternalLink/></a>
                </div>
            </header>
            <div className={styles.previewBody}>
                <div className={styles.stage} ref={stage}>
                    <div className={styles.screen} style={{width: width * scale, height: stageSize.height}}>
                        <iframe ref={frame} key={revision} className={styles.frame} src={previewHref(path)} title="Ather website preview"
                            sandbox="allow-same-origin allow-scripts" referrerPolicy="same-origin"
                            onLoad={onFrameLoad} onError={() => { setFrameError(true); setLoaded(true); }}
                            style={{ width, height: viewportHeight, transform: 'scale(' + scale + ')', pointerEvents: loaded && !frameError ? 'auto' : 'none' }}/>
                        {(!loaded || frameError) && <div className={styles.loading} role="status">{frameError ? <><span>Unable to load preview.</span><button type="button" className={styles.resetButton} onClick={() => goTo(path)}>Retry</button></> : <div className={styles.previewSkeleton} aria-label="Loading preview"><span/><span/><div><span/><span/></div></div>}</div>}
                    </div>
                </div>
            </div>
        </section>
    </main>;
}
