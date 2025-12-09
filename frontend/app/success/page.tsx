'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/hooks/useAuthStore';
import toast from 'react-hot-toast';

export default function SuccessPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const sessionId = searchParams.get('session_id');
    const { user, accessToken, setUser } = useAuthStore();
    const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'processing'>('loading');
    const [sessionData, setSessionData] = useState<any>(null);

    useEffect(() => {
        if (!sessionId) {
            setStatus('error');
            return;
        }

        const verifyPayment = async () => {
            try {
                setStatus('processing');
                
                // Verify the session with the backend
                const res = await fetch(`http://localhost:8000/api/payment/verify-session/${sessionId}`);
                
                if (res.ok) {
                    const data = await res.json();
                    setSessionData(data);
                    
                    // Check payment status
                    if (data.status === 'paid') {
                        // Call authenticated endpoint to process payment and update user
                        if (accessToken) {
                            try {
                                const processRes = await fetch(`http://localhost:8000/api/payment/verify-session/${sessionId}`, {
                                    method: 'POST',
                                    headers: {
                                        'Authorization': `Bearer ${accessToken}`
                                    }
                                });
                                
                                if (processRes.ok) {
                                    // Refresh subscription status to update auth store
                                    await refreshSubscriptionStatus();
                                }
                            } catch (err) {
                                console.error('Failed to process payment:', err);
                            }
                        }
                        setStatus('success');
                    } else if (data.status === 'unpaid') {
                        setStatus('error');
                    } else {
                        // For subscription payments that are still processing
                        if (accessToken) {
                            setTimeout(async () => {
                                try {
                                    const processRes = await fetch(`http://localhost:8000/api/payment/verify-session/${sessionId}`, {
                                        method: 'POST',
                                        headers: {
                                            'Authorization': `Bearer ${accessToken}`
                                        }
                                    });
                                    if (processRes.ok) {
                                        await refreshSubscriptionStatus();
                                    }
                                } catch (err) {
                                    console.error('Failed to process pending payment:', err);
                                }
                            }, 2000);
                        }
                        setStatus('success');
                    }
                } else {
                    setStatus('error');
                }
            } catch (err) {
                console.error('Verification error:', err);
                setStatus('error');
            }
        };

        const refreshSubscriptionStatus = async () => {
            if (!accessToken) return;

            try {
                const res = await fetch('http://localhost:8000/api/payment/subscription-status', {
                    headers: { Authorization: `Bearer ${accessToken}` }
                });

                if (res.ok) {
                    const data = await res.json();
                    if (data.isPro && user) {
                        // Update the auth store with new user data
                        setUser({
                            ...user,
                            isPro: true
                        });
                        toast.success('Pro account activated!');
                    }
                }
            } catch (err) {
                console.error('Failed to refresh subscription status:', err);
            }
        };

        verifyPayment();
    }, [sessionId, accessToken, user, setUser]);

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-slate-900/50 border border-slate-800 rounded-2xl p-8 text-center">
                {status === 'loading' && (
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500 mx-auto"></div>
                )}

                {status === 'processing' && (
                    <div className="space-y-4">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500 mx-auto"></div>
                        <p className="text-slate-300">Verifying your payment...</p>
                    </div>
                )}

                {status === 'success' && (
                    <>
                        <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-green-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/25 animate-bounce">
                            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <h1 className="text-3xl font-bold text-white mb-2">Payment Successful! 🎉</h1>
                        <p className="text-slate-300 mb-4">
                            Thank you for upgrading! Your Pro account is now active.
                        </p>
                        <p className="text-slate-400 text-sm mb-6">
                            {user ? `Welcome, ${user.name}! Enjoy premium features.` : 'Your subscription is ready.'}
                        </p>

                        {sessionData && (
                            <div className="bg-slate-800/50 rounded-lg p-4 mb-6 text-left">
                                <p className="text-xs text-slate-500 mb-2">Session Details:</p>
                                <p className="text-sm text-slate-300 font-mono break-all">{sessionData.sessionId}</p>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Link
                                href="/chat"
                                className="block w-full px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-lg font-medium transition-all shadow-lg shadow-indigo-500/25"
                            >
                                Start Using Pro Features
                            </Link>
                            <Link
                                href="/pricing"
                                className="block w-full px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-all"
                            >
                                View Plans
                            </Link>
                        </div>
                    </>
                )}

                {status === 'error' && (
                    <>
                        <div className="w-16 h-16 bg-gradient-to-br from-rose-400 to-red-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-rose-500/25">
                            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </div>
                        <h1 className="text-2xl font-bold text-white mb-2">Payment Incomplete</h1>
                        <p className="text-slate-400 mb-6">
                            We couldn't complete your payment. Please try again or contact support if you were charged.
                        </p>

                        <div className="space-y-2">
                            <Link
                                href="/pricing"
                                className="block w-full px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium transition-all"
                            >
                                Try Again
                            </Link>
                            <Link
                                href="/chat"
                                className="block w-full px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-all"
                            >
                                Go to Chat
                            </Link>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
