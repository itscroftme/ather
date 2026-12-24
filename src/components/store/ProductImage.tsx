'use client';
import { useState, type CSSProperties } from 'react';
import { safeConfigHref } from '@/lib/config-links';
export function ProductImage({ src, alt, className = '', loading = 'lazy', style }: {
    src?: string;
    alt: string;
    className?: string;
    loading?: 'lazy' | 'eager';
    style?: CSSProperties;
}) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const image = safeConfigHref(src);
    if (!image || failedSrc === image) return null;
    return <img src={image} alt={alt} loading={loading} decoding="async" style={style} className={className} onError={() => setFailedSrc(image)}/>;
}
