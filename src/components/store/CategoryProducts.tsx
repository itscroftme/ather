'use client';
import type { StoreProduct } from './ProductModal';
import { ProductCard } from './ProductCard';
export function CategoryProducts({ products }: {
    products: StoreProduct[];
}) {
    return <div className="ather-grid">{products.map(product => <ProductCard key={product.id} product={product}/>)}</div>;
}
