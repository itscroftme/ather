'use client';
import {useSettings} from '@/context/SettingsContext';
export function AddonVisibility({id,children}:{id:'staff'|'faq'|'news';children:React.ReactNode}){
 const {addonConfig}=useSettings();
 return addonConfig.addons[id]?children:<section className="ather-panel ather-content-panel"><p className="text-text-muted">This addon is disabled in the current configuration.</p></section>;
}
