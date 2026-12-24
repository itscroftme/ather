'use client';
import { useEffect, useState } from 'react';
import { FaBullseye } from 'react-icons/fa';
import { formatMoney } from '@/lib/money';
import styles from './CommunityModules.module.css';
interface Goal {
    header?: string;
    percentage: number;
    target: number;
    total_payments: number;
    currency: string | null;
}
export function CommunityGoal() {
    const [goal, setGoal] = useState<Goal | null>(null);
    useEffect(() => {
        const c = new AbortController();
        fetch('/api/tebex/store', { signal: c.signal })
            .then(r => r.json())
            .then(d => {
            if (!c.signal.aborted && d.success)
                setGoal(d.data?.communityGoal ?? null);
        })
            .catch(() => { });
        return () => c.abort();
    }, []);
    if (!goal || !Number.isFinite(Number(goal.percentage)))
        return null;
    const progress = Math.min(100, Math.max(0, Number(goal.percentage)));
    const amountLine = goal.currency && Number(goal.target) > 0
        ? `${formatMoney(goal.total_payments, goal.currency)} raised of ${formatMoney(goal.target, goal.currency)}`
        : null;
    return (<section className={styles.goal}>
      <FaBullseye className={styles.goalIcon} aria-hidden="true"/>
      <div className={styles.goalContent}>
        <div className={styles.goalHeader}>
          <div className={styles.goalCopy}>
            <h2 className={styles.goalTitle}>{goal.header || 'Community Goal'}</h2>
            {amountLine && <p className={styles.goalAmount}>{amountLine}</p>}
          </div>
          <span className={styles.goalPercent}>{Math.floor(progress)}%</span>
        </div>
        <div role="progressbar" aria-label={goal.header || 'Community Goal'} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} className={styles.goalTrack}>
          <div className={styles.goalFill} style={{ width: `${progress}%` }}/>
        </div>
      </div>
    </section>);
}
