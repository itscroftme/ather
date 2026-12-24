import type { Metadata } from 'next';
import { VoteContent } from '@/components/website/VoteContent';
export const metadata:Metadata={title:'Vote'};
export default function VotePage(){return <VoteContent/>;}
