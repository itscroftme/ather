import { DemoWidget } from '@/components/layout/DemoWidget';
import { demoCredentials } from '@/lib/cms/demo';
import { Masthead } from '@/components/layout/Masthead';
import { WebsiteHeader } from '@/components/website/WebsiteHeader';
import { WebsiteFooter } from '@/components/website/WebsiteFooter';
import { AnnouncementBanner } from '@/components/store/AnnouncementBanner';
import { BackToTop } from '@/components/layout/BackToTop';
export default function WebsiteLayout({ children }: { children: React.ReactNode }) {
    return <div className="min-h-screen flex flex-col">
      <AnnouncementBanner area="website"/>
      <Masthead><WebsiteHeader/></Masthead>
      <main className="ather-container ather-website-content flex-1 min-w-0">{children}</main>
      <WebsiteFooter/><BackToTop/>{demoCredentials() && <DemoWidget/>}
    </div>;
}
