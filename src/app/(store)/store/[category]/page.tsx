import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { getTebexServerClient } from '@/lib/tebex/client';
import { resolveCatalogCategory } from '@/lib/tebex/category-lookup';
import CategoryPageClient from './CategoryPageClient';
import CategoryUnavailable from './CategoryUnavailable';

interface CategoryPageProps {params:Promise<{category:string}>}

// Metadata and page rendering share this request's lookup, including failures.
const getCategoryBySlug=cache((slug:string)=>resolveCatalogCategory(()=>getTebexServerClient().getCategories(false),slug));

export async function generateMetadata({params}:CategoryPageProps):Promise<Metadata>{
    const result=await getCategoryBySlug((await params).category);
    return {title:result.kind==='found'?result.category.name:result.kind==='missing'?'Page not found':'Store temporarily unavailable'};
}
export default async function CategoryPage({params}:CategoryPageProps){
    const result=await getCategoryBySlug((await params).category);
    if(result.kind==='missing')notFound();
    if(result.kind==='unavailable')return <CategoryUnavailable/>;
    return <CategoryPageClient categoryId={String(result.category.id)}/>;
}
