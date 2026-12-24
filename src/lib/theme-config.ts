import {themeColorScheme,heroThemeVariables,brandForeground} from './theme-contrast';
import type { CSSProperties } from 'react';
import { defaultColors } from '@/lib/cms/config-defaults';
import { isHexColor, type ThemeColors } from '@/lib/cms/config-schema';

export const themeVariables: Record<keyof ThemeColors, string> = {
    primary: '--ather-primary', primaryDepth: '--ather-depth', background: '--ather-bg', surface: '--ather-surface',
    productCard: '--ather-card', border: '--ather-border', heading: '--ather-heading', text: '--ather-text', muted: '--ather-muted',
};
export function getThemeStyle(colors: ThemeColors = defaultColors) {
    const colorStyle = Object.fromEntries(Object.entries(themeVariables).map(([key, variable]) => {
        const name = key as keyof ThemeColors;
        return [variable, isHexColor(colors[name]) ? colors[name] : defaultColors[name]];
    }));
    const background=isHexColor(colors.background)?colors.background:defaultColors.background;
    const scheme=themeColorScheme(background);
    return {
        ...colorStyle,
        ...heroThemeVariables(background),
        '--ather-account-ink':brandForeground(isHexColor(colors.primary)?colors.primary:defaultColors.primary),
        '--ather-button-radius': '6px', '--ather-button-depth': '0px',
        '--ather-card-radius': '8px', '--ather-card-depth': '0px', '--ather-card-border-width': '0px',
        '--ather-container': '1320px', '--ather-header': '64px', '--ather-hero': '280px',
        '--ather-hero-logo': '320px', '--ather-gap': '16px',
        '--ather-cols-mobile': 1, '--ather-cols-tablet': 2, '--ather-cols-desktop': 3, '--ather-cols-wide': 3,
        colorScheme: scheme,
    } as CSSProperties;
}
