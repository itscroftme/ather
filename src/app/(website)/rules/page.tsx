import type { Metadata } from 'next';
import { RulesContent } from '@/components/website/RulesContent';
export const metadata: Metadata = { title: 'Rules' };
export default function RulesPage() { return <RulesContent/>; }
