import {NextResponse} from 'next/server';
/** Keep upstream failures separate from a verified missing category; do not leak provider error bodies. */
export function catalogUnavailable(){
    return NextResponse.json({success:false,code:'STORE_UNAVAILABLE',error:'Store temporarily unavailable. Please try again shortly.'},{status:503,headers:{'Cache-Control':'private, no-store, max-age=0','Retry-After':'15'}});
}
