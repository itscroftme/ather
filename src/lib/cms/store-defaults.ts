import settingsData from '@/data/settings.json';
import announcement from '@/data/announcement.json';
import gifting from '@/data/gifting.json';
import {normalizeStoreContent,type StoreContent} from './store-schema';
const fallback:StoreContent={
    options:{
        showFeaturedPackages:true,featuredTitle:'Featured packages',featuredLimit:4,featuredPackageIds:[],categoryIcons:{},
        showStoreDescription:true,showTopCustomers:true,showRecentPayments:true,recentPaymentsLimit:12,showCommunityGoal:true,
        showGiftCardInput:true,showCreatorCodeInput:true,showCouponInput:true,
    },announcement:{enabled:false,websiteEnabled:false,title:"Welcome to the official store",description:"",endsAt:"",button:{enabled:false,text:"Explore packages",href:"/store"}},gifting:{enabled:true}
};

export const defaultStore=normalizeStoreContent(settingsData,announcement,gifting,fallback);
