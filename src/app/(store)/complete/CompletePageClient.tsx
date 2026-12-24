'use client';
import { useCallback, useEffect, useRef, useState, } from 'react';
import { FaCheckCircle, FaClock, FaExclamationTriangle, } from 'react-icons/fa';
import { Button } from '@/components/ui/Button';
import { StoreLayout } from '@/components/store/StoreLayout';
import { useCart } from '@/context/CartContext';
type CompletionState = 'checking' | 'pending' | 'complete' | 'error';
const POLL_INTERVAL_MS = 2000;
const MAX_POLL_DURATION_MS = 90000;
const REQUEST_TIMEOUT_MS = 10000;
export default function CompletePageClient() {
    const { clearCart } = useCart();
    const [state, setState,] = useState<CompletionState>('checking');
    const [message, setMessage,] = useState('Confirming your payment with Tebex…');
    const runIdRef = useRef(0);
    const verifyPayment = useCallback(async () => {
        const runId = ++runIdRef.current;
        const startedAt = Date.now();
        let attempt = 0;
        setState('checking');
        setMessage('Confirming your payment with Tebex…');
        while (runIdRef.current === runId) {
            attempt += 1;
            try {
                const controller = new AbortController();
                const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
                const transactionId = new URLSearchParams(window.location.search).get('txn-id');
                const statusUrl = transactionId
                    ? `/api/tebex/checkout/status?txn-id=${encodeURIComponent(transactionId)}`
                    : '/api/tebex/checkout/status';
                let response: Response;
                try {
                    response = await fetch(statusUrl, {
                        method: 'GET',
                        cache: 'no-store',
                        credentials: 'same-origin',
                        headers: {
                            Accept: 'application/json',
                        },
                        signal: controller.signal,
                    });
                }
                finally {
                    window.clearTimeout(timeoutId);
                }
                const data = await response
                    .json()
                    .catch(() => null);
                if (runIdRef.current !==
                    runId) {
                    return;
                }
                if (response.ok &&
                    data?.success &&
                    data?.status ===
                        'complete') {
                    await clearCart();
                    if (runIdRef.current !==
                        runId) {
                        return;
                    }
                    setState('complete');
                    setMessage('Thank you for your purchase!');
                    return;
                }
                if (response.ok &&
                    data?.success &&
                    data?.status ===
                        'pending') {
                    setState('pending');
                    setMessage('Your payment is processing. This page will update automatically.');
                }
                else if (response.status ===
                    404 &&
                    data?.status ===
                        'missing_session') {
                    setState('error');
                    setMessage('We could not find the checkout session for this payment.');
                    return;
                }
                else {
                    setState('pending');
                    setMessage('We are still checking your payment status. Please keep this page open.');
                }
            }
            catch (error) {
                if (runIdRef.current !==
                    runId) {
                    return;
                }
                console.error(`[Complete] Verification attempt ${attempt} failed:`, error);
                setState('pending');
                setMessage('We are still checking your payment status. Please keep this page open.');
            }
            if (Date.now() -
                startedAt >=
                MAX_POLL_DURATION_MS) {
                if (runIdRef.current !==
                    runId) {
                    return;
                }
                setState('error');
                setMessage('Your payment is taking longer than expected to confirm. This does not mean the payment failed. You can check again safely.');
                return;
            }
            await new Promise(resolve => window.setTimeout(resolve, POLL_INTERVAL_MS));
        }
    }, [clearCart]);
    useEffect(() => {
        void verifyPayment();
        return () => {
            runIdRef.current += 1;
        };
    }, [verifyPayment]);
    const isComplete = state === 'complete';
    const isError = state === 'error';
    return (<StoreLayout>
      <div className="relative z-20 pb-12">
        <div className="ather-panel p-6 sm:p-8 max-w-3xl mx-auto">
          <div className="flex flex-col items-center justify-center text-center py-8 sm:py-12">
            <div className="flex items-center justify-center w-20 h-20 rounded-full bg-brand/10 mb-6">
              {isComplete ? (<FaCheckCircle className="w-12 h-12 text-brand"/>) : isError ? (<FaExclamationTriangle className="w-10 h-10 text-brand"/>) : (<FaClock className="w-10 h-10 text-brand"/>)}
            </div>

            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-text-heading">
              {isComplete
            ? 'Payment Complete'
            : isError
                ? 'Payment Confirmation Pending'
                : 'Confirming Payment'}
            </h1>

            <p role="status" className="mt-3 max-w-xl text-sm sm:text-base text-text-muted">
              {message}
            </p>

            {isComplete && (<Button variant="primary" size="lg" className="mt-8 h-11 px-6 rounded-sm" onClick={() => {
                window.location.href =
                    '/store';
            }}>
                Return to Store
              </Button>)}

            {isError && (<div className="mt-8 flex flex-col sm:flex-row items-center gap-3">
                <Button variant="primary" size="lg" className="h-11 px-6 rounded-sm" onClick={() => void verifyPayment()}>
                  Check Payment Again
                </Button>

                <Button variant="secondary" size="lg" className="h-11 px-6 rounded-sm" onClick={() => {
                window.location.href =
                    '/store';
            }}>
                  Return to Store
                </Button>
              </div>)}
          </div>
        </div>
      </div>
    </StoreLayout>);
}
