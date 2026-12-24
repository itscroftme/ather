'use client';
import { useEffect, useState } from 'react';
export function CategoryDescription({ description }: {
    description?: string | null;
}) {
    const [text, setText] = useState('');
    useEffect(() => {
        if (typeof description !== 'string' || !description.trim()) {
            setText('');
            return;
        }
        const parsed = new DOMParser().parseFromString(description, 'text/html');
        parsed.querySelectorAll('script,style,iframe,object,embed,svg,template,noscript').forEach(node => node.remove());
        parsed.querySelectorAll('br').forEach(node => node.replaceWith(parsed.createTextNode('\n')));
        parsed.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6').forEach(node => node.append(parsed.createTextNode('\n')));
        setText((parsed.body.textContent || '').split('\n').map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n'));
    }, [description]);
    return text ? <p className="ather-category-description">{text}</p> : null;
}
