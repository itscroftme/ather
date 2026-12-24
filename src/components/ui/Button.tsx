'use client';
import * as React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils/helpers';
import { LoadingSpinner } from './LoadingSpinner';
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
    href?: string;
    target?: string;
    className?: string;
    loading?: boolean;
    loadingLabel?: string;
    children?: React.ReactNode;
}
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ variant = 'primary', size = 'md', href, target, className = '', children, loading = false, loadingLabel = 'Loading', disabled, ...props }, ref) => {
    const sizeClasses = {
        sm: 'px-4 py-2 text-sm gap-1.5 h-10',
        md: 'px-6 py-2.5 text-base gap-2 h-12',
        lg: 'px-8 py-3 text-lg gap-2.5 h-14'
    };
    const variantClasses = {
        primary: 'ather-button-primary',
        secondary: 'ather-button-secondary',
        ghost: 'text-text-body hover:text-text-heading hover:bg-surface bg-transparent'
    };
    const baseClasses = cn("ather-button inline-flex items-center justify-center select-none transition-[transform,box-shadow] duration-150", sizeClasses[size], variantClasses[variant], loading && 'ather-button-is-loading', className);
    const unavailable = disabled || loading;
    const content = loading ? <><span aria-hidden="true" className="ather-button-loading-content">{children}</span><span className="ather-button-spinner"><LoadingSpinner/></span></> : children;
    const ariaLabel = loading ? loadingLabel : props['aria-label'];
    if (href) {
        return <Link href={href} target={target} rel={target === "_blank" ? "noopener noreferrer" : undefined} className={baseClasses} data-size={size} aria-busy={loading || undefined} aria-disabled={unavailable || undefined} tabIndex={unavailable ? -1 : props.tabIndex} onClick={event => {
            if (unavailable) { event.preventDefault(); return; }
            (props.onClick as unknown as React.MouseEventHandler<HTMLAnchorElement> | undefined)?.(event);
        }} aria-label={ariaLabel}>{content}</Link>;
    }
    return <button ref={ref} type="button" data-size={size} className={baseClasses} {...props} disabled={unavailable} aria-busy={loading || undefined} aria-label={ariaLabel}>{content}</button>;
});
Button.displayName = 'Button';
