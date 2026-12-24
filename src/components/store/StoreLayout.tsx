import type { ReactNode } from 'react';
export function StoreLayout({ children }: { children: ReactNode }) {
    return <div className="ather-inner-page min-w-0">{children}</div>;
}
