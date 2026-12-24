'use client';
import { useSettings } from '@/context/SettingsContext';
export function HomeContent(){
    const {pages:{home}}=useSettings();
    return <section className="ather-panel ather-content-panel">
        <h1>{home.title}</h1>
        <div className="ather-prose whitespace-pre-line">{home.description}</div>
    </section>;
}
