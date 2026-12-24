'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
export function StoreDialog({ open, onClose, label, children, className = '', busy = false, drawer = false }: {
    open: boolean;
    onClose: () => void;
    label: string;
    children: ReactNode;
    className?: string;
    busy?: boolean;
    drawer?: boolean;
}) {
    if (!open || typeof document === 'undefined')
        return null;
    return createPortal(<DialogBody onClose={onClose} label={label} className={className} busy={busy} drawer={drawer}>{children}</DialogBody>, document.body);
}
function DialogBody({ onClose, label, children, className, busy, drawer }: {
    onClose: () => void;
    label: string;
    children: ReactNode;
    className: string;
    busy: boolean;
    drawer: boolean;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => { const d = ref.current; if (!d)
        return; d.showModal(); return () => { if (d.open)
        d.close(); }; }, []);
    return <dialog ref={ref} aria-label={label} className={`ather-dialog ${drawer ? 'ather-drawer' : ''} ${className}`} onCancel={e => { e.preventDefault(); if (!busy)
        onClose(); }} onClick={e => { if (e.target === e.currentTarget && !busy) {
        const r = e.currentTarget.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            onClose();
    } }}>{children}</dialog>;
}
