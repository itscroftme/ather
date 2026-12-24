/** Older saved layout identifiers are ignored; every comparison uses the native design. */
export type RankFeature={label:string;values:Record<string,string>;description?:string;group?:string};
export type RankCategory={packageIds:number[];features:RankFeature[];highlightPackageId?:number|null;highlightLabel?:string};
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v:unknown,max:number)=>typeof v==='string'&&v.length<=max;
const id=(v:string)=>/^[1-9]\d{0,14}$/.test(v);
export function validRankCategory(c:unknown):c is RankCategory {
 if(!record(c)||!Array.isArray(c.packageIds)||c.packageIds.length>8||new Set(c.packageIds).size!==c.packageIds.length||!c.packageIds.every(p=>Number.isSafeInteger(p)&&p>0))return false;
 const packages=c.packageIds as number[];
 if(c.highlightPackageId!==undefined&&c.highlightPackageId!==null&&(!Number.isSafeInteger(c.highlightPackageId)||!packages.includes(c.highlightPackageId as number)))return false;
 if(c.highlightLabel!==undefined&&!text(c.highlightLabel,48))return false;
 return Array.isArray(c.features)&&c.features.length<=40&&c.features.every(f=>record(f)&&text(f.label,100)&&(f.description===undefined||text(f.description,1000))&&(f.group===undefined||text(f.group,80))&&record(f.values)&&Object.entries(f.values).every(([k,val])=>id(k)&&packages.includes(Number(k))&&text(val,160)));
}
export function rankValueKind(value:string|undefined):'yes'|'no'|'text'|'empty' {
 const v=value?.trim().toLowerCase();
 if(!v)return 'empty';
 return v==='yes'?'yes':v==='no'?'no':'text';
}
