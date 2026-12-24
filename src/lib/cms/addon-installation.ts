import {installedAddonIds} from '../../generated/addons';
import type {AddonId} from './addon-schema';

const folderIds:Record<AddonId,string>={staff:'staff',faq:'faq',news:'news',ranksTable:'rank-table'};

/** Installation is a build-time fact; a saved database toggle is not proof of installation. */
export function addonInstalled(id:AddonId, installed:readonly string[]=installedAddonIds){
    return installed.includes(folderIds[id]);
}
export function addonActive(id:AddonId, toggles:Record<AddonId,boolean>, installed:readonly string[]=installedAddonIds){
    return addonInstalled(id,installed)&&toggles[id];
}
