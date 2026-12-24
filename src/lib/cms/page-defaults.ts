import home from '@/data/home.json';
import rules from '@/data/rules.json';
import vote from '@/data/vote.json';
import staff from '@/data/staff.json';
import { defaultSettings } from './config-defaults';
import type { PageContent, NavigationContent } from './page-schema';
export const defaultNavigation:NavigationContent={homeLabel:'Home',rulesLabel:'Rules',voteLabel:'Vote',staffLabel:'Staff',rules:defaultSettings.showRulesLink,vote:defaultSettings.showVoteLink,staff:true};
export const defaultPages:PageContent={home,rules,vote:{...vote,configured:true},staff,navigation:defaultNavigation};
