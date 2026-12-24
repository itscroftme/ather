import { DemoWidget } from '@/components/layout/DemoWidget';
import { demoCredentials } from '@/lib/cms/demo';
import { SharedCommerceLayout } from '@/components/store/CommerceLayout';
import { StoreHeader } from '@/components/layout/StoreHeader';
import { Masthead } from '@/components/layout/Masthead';
import { StoreFooter } from '@/components/layout/StoreFooter';
import { StoreCart } from '@/components/layout/StoreCart';
import { StoreBackToTop } from '@/components/layout/BackToTop';
import { AnnouncementBanner } from '@/components/store/AnnouncementBanner';
import { CommerceProviders } from '@/components/providers/CommerceProviders';
export default function StoreLayout({ children }: { children: React.ReactNode }) {
    return <CommerceProviders>
      <div className="min-h-screen flex flex-col">
        <AnnouncementBanner/>
        <Masthead homeHref="/store"><StoreHeader/></Masthead>
        <div className="flex-1 min-w-0"><SharedCommerceLayout>{children}</SharedCommerceLayout></div>
        <StoreFooter/><StoreBackToTop/><StoreCart/>{demoCredentials() && <DemoWidget/>}
      </div>
    </CommerceProviders>;
}
