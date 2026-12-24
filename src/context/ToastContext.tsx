'use client';
import { createContext, useContext, useState, useEffect, useCallback, ReactNode, } from 'react';
import { createPortal } from 'react-dom';
import { ToastCard } from '@/components/ui/ToastCard';
type ToastType = 'success' | 'error' | 'warning' | 'info';
interface Toast {
    id: number;
    type: ToastType;
    message: string;
}
interface ToastContextType {
    success: (message: string) => void;
    error: (message: string) => void;
    warning: (message: string) => void;
    info: (message: string) => void;
}
const ToastContext = createContext<ToastContextType | undefined>(undefined);
export function ToastProvider({ children, }: {
    children: ReactNode;
}) {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const [toastTarget, setToastTarget] = useState<HTMLElement | null>(null);
    useEffect(() => {
        const update = () => { const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog.ather-dialog[open]'); setToastTarget(dialogs.item(dialogs.length - 1) || document.body); };
        update();
        const observer = new MutationObserver(update);
        observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
        return () => observer.disconnect();
    }, []);
    const removeToast = useCallback((id: number) => {
        setToasts(current => current.filter(toast => toast.id !== id));
    }, []);
    const addToast = useCallback((type: ToastType, message: string) => {
        const id = Date.now() + Math.random();
        setToasts(current => [
            ...current,
            {
                id,
                type,
                message,
            },
        ]);
        setTimeout(() => {
            removeToast(id);
        }, 4000);
    }, [removeToast]);
    const success = useCallback((message: string) => addToast('success', message), [addToast]);
    const error = useCallback((message: string) => addToast('error', message), [addToast]);
    const warning = useCallback((message: string) => addToast('warning', message), [addToast]);
    const info = useCallback((message: string) => addToast('info', message), [addToast]);
    return (<ToastContext.Provider value={{
            success,
            error,
            warning,
            info,
        }}>
      {children}

      {toastTarget && createPortal(<div className="ather-toast-stack" aria-label="Notifications">
          {toasts.map(toast => (<ToastCard key={toast.id} type={toast.type} message={toast.message} onClose={() => removeToast(toast.id)}/>))}
        </div>, toastTarget)}
    </ToastContext.Provider>);
}
export function useToast() {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
}
