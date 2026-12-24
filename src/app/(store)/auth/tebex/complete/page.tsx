import type { Metadata } from 'next';
import AuthCompleteClient from './AuthCompleteClient';
export const metadata: Metadata = { title: 'Minecraft Login' };
export default function Page() { return <AuthCompleteClient />; }
