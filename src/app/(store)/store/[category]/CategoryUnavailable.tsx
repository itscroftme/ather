'use client';
import {useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@/components/ui/Button';
export default function CategoryUnavailable(){
    const router=useRouter();
    const [pending,startTransition]=useTransition();
    return <section className="ather-panel ather-section">
        <h1 className="ather-category-heading mb-3">Store temporarily unavailable</h1>
        <p role="alert" className="mb-5">We couldn't connect to the store. Please try again shortly.</p>
        <div className="flex flex-wrap gap-3">
            <Button loading={pending} loadingLabel="Retrying store connection" onClick={()=>startTransition(()=>router.refresh())}>Try again</Button>
            <Button href="/store" variant="secondary">Back to store</Button>
        </div>
    </section>;
}
