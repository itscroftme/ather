import type { Metadata } from 'next';
import CompletePageClient from './CompletePageClient';
export const metadata: Metadata = {
    title: 'Complete',
};
export default function CompletePage() {
    return <CompletePageClient />;
}
