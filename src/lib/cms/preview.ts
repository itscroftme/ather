// The CMS preview never navigates to checkout, admin, external URLs or arbitrary routes.
export const CMS_PREVIEW_PARAM = 'atherPreview';

export const PREVIEW_DEVICES = {
    desktop: { label: 'Desktop', width: 1440 },
    tablet: { label: 'Tablet', width: 768 },
    mobile: { label: 'Mobile', width: 390 },
} as const;

export function isPreviewPath(path: string) {
    if (['/', '/rules', '/vote', '/staff', '/news', '/faq', '/store'].includes(path)) return true;
    return /^\/(?:store|news)\/[a-zA-Z0-9%._~-]+$/.test(path) && !/%2f|%5c|%00/i.test(path);
}

export function previewHref(path: string) {
    return (isPreviewPath(path) ? path : '/') + '?' + CMS_PREVIEW_PARAM + '=1';
}

export function isCmsPreview() {
    return typeof window !== 'undefined' && window.parent !== window &&
        new URLSearchParams(window.location.search).get(CMS_PREVIEW_PARAM) === '1';
}

export const CMS_PREVIEW_READY = 'ather:preview-ready';
export const CMS_PREVIEW_UPDATE = 'ather:preview-update';
