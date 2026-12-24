'use client';
import Link from 'next/link';
import { FaArrowRight } from 'react-icons/fa';
import { useSettings } from '@/context/SettingsContext';


export default function HomeNews({news,installed}:{news:{slug:string;title:string;date:string;dateLabel:string}[];installed:boolean}) {
    const {addonConfig}=useSettings();
    return (
        <div style={{display:"contents"}}>
            
            {installed && addonConfig.addons.news && (
                <section className="ather-panel ather-content-panel ather-home-news">
                    <div className="ather-home-news-header">
                        <h2>Latest news</h2>
                        <Link href="/news" className="ather-news-more">View all news <FaArrowRight aria-hidden="true"/></Link>
                    </div>
                    {news.length ? (
                        <div className="ather-home-news-grid">
                            {news.map(item => (
                                <Link className="ather-home-news-item" href={`/news/${item.slug}`} key={item.slug}>
                                    <time dateTime={item.date}>{item.dateLabel}</time>
                                    <strong>{item.title}</strong>
                                    <FaArrowRight className="ather-home-news-arrow" aria-hidden="true"/>
                                </Link>
                            ))}
                        </div>
                    ) : <p className="text-text-muted text-sm">No news published yet.</p>}
                </section>
            )}
        </div>
    );
}
