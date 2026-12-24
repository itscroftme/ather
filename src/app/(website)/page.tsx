import {HomeContent} from '@/components/website/HomeContent';
import HomeNews from '@/components/website/HomeNews';
import {getLatestNews,newsEnabled} from '@/generated/news';
import {getPublishedConfig} from '@/lib/cms/published-config';
import {previewAuthorized} from '@/lib/cms/addon-access';
export default async function HomePage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const show=newsEnabled&&((await getPublishedConfig()).addonConfig.addons.news||await previewAuthorized(searchParams));
 return <div className="ather-home-layout"><HomeContent/><HomeNews installed={newsEnabled} news={show?await getLatestNews():[]}/></div>;
}
