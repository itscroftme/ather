'use client';
import { useEffect, useState } from 'react';
const ALLOWED_TAGS = new Set([
    'A', 'B', 'BLOCKQUOTE', 'BR', 'CODE', 'DIV', 'EM', 'H1', 'H2', 'H3', 'H4',
    'HR', 'I', 'IMG', 'LI', 'OL', 'P', 'PRE', 'SPAN', 'STRONG', 'SUB', 'SUP',
    'TABLE', 'TBODY', 'TD', 'TH', 'THEAD', 'TR', 'U', 'UL',
]);
const DROP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'BUTTON',
    'LINK', 'META', 'SVG', 'MATH', 'VIDEO', 'AUDIO',
]);
function isSafeUrl(value: string, allowMailto = false): boolean {
    const trimmed = value.trim();
    if (!trimmed)
        return false;
    if (trimmed.startsWith('/') || trimmed.startsWith('#'))
        return true;
    try {
        const parsed = new URL(trimmed, window.location.origin);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:')
            return true;
        return allowMailto && parsed.protocol === 'mailto:';
    }
    catch {
        return false;
    }
}
function sanitizeHtml(html: string): string {
    if (typeof window === 'undefined' || typeof DOMParser === 'undefined')
        return '';
    const document = new DOMParser().parseFromString(html, 'text/html');
    const visit = (element: Element) => {
        for (const child of Array.from(element.children)) {
            if (DROP_TAGS.has(child.tagName)) {
                child.remove();
                continue;
            }
            if (!ALLOWED_TAGS.has(child.tagName)) {
                visit(child);
                child.replaceWith(...Array.from(child.childNodes));
                continue;
            }
            for (const attribute of Array.from(child.attributes)) {
                const name = attribute.name.toLowerCase();
                const value = attribute.value;
                if (child.tagName === 'A') {
                    if (name === 'href' && isSafeUrl(value, true))
                        continue;
                    if (name === 'target' && value === '_blank')
                        continue;
                    if (name === 'title')
                        continue;
                }
                if (child.tagName === 'IMG') {
                    if (name === 'src' && isSafeUrl(value))
                        continue;
                    if (name === 'alt' || name === 'title')
                        continue;
                    if ((name === 'width' || name === 'height') && /^\d{1,4}$/.test(value))
                        continue;
                }
                child.removeAttribute(attribute.name);
            }
            if (child.tagName === 'A') {
                child.setAttribute('rel', 'noopener noreferrer');
            }
            if (child.tagName === 'IMG') {
                child.setAttribute('loading', 'lazy');
                child.setAttribute('decoding', 'async');
            }
            visit(child);
        }
    };
    visit(document.body);
    return document.body.innerHTML;
}
export function SafeRichText({ html, className = '', }: {
    html: string;
    className?: string;
}) {
    const [safeHtml, setSafeHtml] = useState('');
    useEffect(() => {
        setSafeHtml(sanitizeHtml(html));
    }, [html]);
    if (!safeHtml) {
        return html.trim() ? (<p className={className}>
        {html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()}
      </p>) : null;
    }
    return (<div className={className} dangerouslySetInnerHTML={{ __html: safeHtml }}/>);
}
