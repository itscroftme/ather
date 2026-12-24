import type { Metadata } from 'next';
import HomePageClient from './HomePageClient';
export const metadata: Metadata = {
    title: 'Store',
};
export default function StorePage() {
    return <HomePageClient />;
}
