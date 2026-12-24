'use client';
import { useState } from 'react';
import { FaChevronRight } from 'react-icons/fa';
import { useSettings } from '@/context/SettingsContext';
export function RulesContent() {
    const {pages:{rules:config}}=useSettings();
    const categories = config.categories;
    const [selected, setSelected] = useState(categories[0]?.id);
    const category = categories.find(c => c.id === selected) ?? categories[0];
    if (!category) return <section className="ather-panel ather-content-panel"><h1>{config.title}</h1><p>No rules configured yet.</p></section>;
    return <div className="ather-rules-layout"><nav className="ather-panel ather-content-panel ather-rule-nav" aria-label="Rule categories"><h2>{config.title}</h2>{categories.map(c => <button key={c.id} type="button" aria-pressed={category.id === c.id} className={`ather-rule-choice ${category.id === c.id ? 'is-active' : ''}`} onClick={() => setSelected(c.id)}>{c.title}<FaChevronRight aria-hidden="true"/></button>)}</nav><section className="ather-panel ather-content-panel" aria-live="polite"><h1>{category.title}</h1><div className="ather-rule-list">{category.rules.map(r => <div key={r.id}><h3>{r.title}</h3><p className="whitespace-pre-line">{r.description}</p></div>)}</div></section></div>;
}
