'use client';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { StoreUIProvider } from '@/context/StoreUIContext';
export function CommerceProviders({ children }: { children: React.ReactNode }) {
    return <StoreUIProvider><AuthProvider><CartProvider>{children}</CartProvider></AuthProvider></StoreUIProvider>;
}
