import type { Metadata } from 'next';
import { Montserrat } from 'next/font/google';
import { getThemeStyle } from '@/lib/theme-config';
import { getPublishedConfig } from '@/lib/cms/published-config';
import './globals.css';
import { safeConfigHref } from '@/lib/config-links';
import Providers from '@/components/providers/Providers';

// Saved configuration must be read at request time, including when the
// application was built before Supabase credentials were supplied.
export const dynamic = 'force-dynamic';

const montserrat = Montserrat({
    subsets: ['latin'], variable: '--font-montserrat', display: 'swap'
});
export async function generateMetadata(): Promise<Metadata> {
    const { settings } = await getPublishedConfig();
    return {
        metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
        title: { default: settings.siteName + ' | Home', template: settings.siteName + ' | %s' },
        icons: { icon: safeConfigHref(settings.favicon) || '/ather-icon.svg' },
        description: settings.siteDescription,
    };
}
export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const { settings, colors, pages, store, addonConfig } = await getPublishedConfig();
    return <html suppressHydrationWarning lang="en" className={montserrat.variable} style={getThemeStyle(colors)}>
        <body suppressHydrationWarning className={`${montserrat.className} antialiased bg-pageBg text-text-body`}>
            <Providers settings={settings} pages={pages} store={store} addonConfig={addonConfig}>{children}</Providers>
        </body>
    </html>;
}
