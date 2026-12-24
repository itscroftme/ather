import type { ComponentType } from 'react';
import type { AddonConfig, RankCategory } from '../lib/cms/addon-schema';
import type { StoreProduct } from '../components/store/ProductModal';
export const RankComparison: ComponentType<{config:RankCategory;products:StoreProduct[]}> = () => null;
export const RankEditor: ComponentType<{config:AddonConfig['ranksTable'];update:(v:AddonConfig['ranksTable'])=>void;goTo:(path:string,showPreview?:boolean)=>void}> = () => null;
