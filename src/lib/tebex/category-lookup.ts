type CategoryIdentity = {id:number;name:string;slug?:string|null};
export type CategoryLookup<T> = {kind:'found';category:T}|{kind:'missing'}|{kind:'unavailable'};

/** A failed or malformed upstream response is not evidence a category is missing. */
export function findCatalogCategory<T extends CategoryIdentity>(categories:T[], requested:string):T|undefined {
    const key=requested.trim().toLowerCase();
    return categories.find(c=>String(c.id)===key||(c.slug||c.name.trim().toLowerCase().replace(/\s+/g,'-')).toLowerCase()===key);
}
export async function resolveCatalogCategory<T extends CategoryIdentity>(load:()=>Promise<T[]>,requested:string):Promise<CategoryLookup<T>>{
    try{
        const categories=await load();
        if(!Array.isArray(categories)||categories.some(c=>!c||typeof c.name!=='string'||!Number.isFinite(c.id)))return {kind:'unavailable'};
        const category=findCatalogCategory(categories,requested);
        return category?{kind:'found',category}:{kind:'missing'};
    }catch{return {kind:'unavailable'};}
}
