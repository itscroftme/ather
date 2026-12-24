'use client';
import { CartSidebar } from '@/components/store/CartSidebar';
import { useStoreUI } from '@/context/StoreUIContext';
export function StoreCart() { const { isCartOpen, closeCart } = useStoreUI(); return <CartSidebar isOpen={isCartOpen} onClose={closeCart}/>; }
