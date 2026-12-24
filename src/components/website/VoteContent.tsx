'use client';
import { FaExternalLinkAlt } from 'react-icons/fa';
import { useSettings } from '@/context/SettingsContext';
import { safeConfigHref } from '@/lib/config-links';
export function VoteContent(){
    const {pages:{vote}}=useSettings();
    const links=vote.voteLinks.flatMap(item=>{
        const href=safeConfigHref(item.url);
        return href&&/^https?:\/\//i.test(href)?[{...item,href}]:[];
    });
    return <section className="ather-panel ather-content-panel">
        <header><h1>{vote.title}</h1>{vote.rewardDescription&&<p className="ather-page-description whitespace-pre-line">{vote.rewardDescription}</p>}</header>
        {links.length?<div className="ather-vote-grid">
            {links.map(item=><a key={item.id} href={item.href} target="_blank" rel="noopener noreferrer" className="ather-button ather-button-primary ather-vote-link">{item.siteName}<FaExternalLinkAlt aria-hidden="true"/></a>)}
        </div>:<p className="text-text-muted">No voting websites have been configured yet.</p>}
    </section>;
}
