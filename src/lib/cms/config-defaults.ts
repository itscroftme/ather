import settingsData from '@/data/settings.json';
import themeData from '@/data/theme.json';
import type { SiteSettings, ThemeColors } from './config-schema';

export const defaultSettings = settingsData as SiteSettings;
export const defaultColors: ThemeColors = themeData.colors;
