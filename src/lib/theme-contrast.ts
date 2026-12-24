/** WCAG relative luminance, also used for native light/dark form control rendering. */
export function relativeLuminance(hex:string) {
    const value=hex.replace(/^#/,'');
    if(!/^[0-9a-f]{6}$/i.test(value))return 0;
    const channels=[0,2,4].map(i=>parseInt(value.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
    return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];
}
export function themeColorScheme(background:string):'light'|'dark' {
    return relativeLuminance(background)>.179?'light':'dark';
}

/** Shared masthead tokens for server rendering and live CMS preview. */
export function heroThemeVariables(background:string):Record<string,string> {
    const light=themeColorScheme(background)==='light';
    // A lighter neutral wash protects the ink on custom mid-luminance themes too.
    const tintStrength=relativeLuminance(background)>.55?'90%':'42%';
    const wash=`color-mix(in srgb, var(--ather-bg) ${tintStrength}, #fff)`;
    return {
        '--ather-hero-base':light?'var(--ather-bg)':'#151c26',
        '--ather-hero-scrim':light
            ?`linear-gradient(180deg, color-mix(in srgb, ${wash} 58%, transparent) 0%, color-mix(in srgb, ${wash} 66%, transparent) 35%, color-mix(in srgb, ${wash} 78%, transparent) 62%, color-mix(in srgb, var(--ather-bg) 93%, transparent) 86%, var(--ather-bg) 100%)`
            :'linear-gradient(180deg, rgb(4 9 15 / 55%) 0%, rgb(4 9 15 / 55%) 55%, rgb(4 9 15 / 62%) 100%)',
        '--ather-hero-fade-opacity':light?'0':'1',
        '--ather-hero-ink':light?'#172033':'#F8FAFC',
        '--ather-hero-secondary-ink':light?'#263448':'#E5EBF3',
        '--ather-hero-particle':light?'color-mix(in srgb, var(--ather-primary) 45%, transparent)':'color-mix(in srgb, var(--ather-primary) 28%, #fff)',
        '--ather-hero-particle-glow':light?'none':'0 0 7px #ffffff55',
    };
}


// Black or white gives the higher WCAG contrast against any valid brand color.
export function brandForeground(primary:string):'#101215'|'#FFFFFF'|'#000000' {
    const l=relativeLuminance(primary);
    const darkContrast=(l+.05)/(relativeLuminance('#101215')+.05);
    const lightContrast=1.05/(l+.05);
    if(darkContrast<4.5 && lightContrast<4.5)return '#000000';
    return darkContrast>=lightContrast?'#101215':'#FFFFFF';
}
