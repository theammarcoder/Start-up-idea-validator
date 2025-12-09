'use client';

import { useState, useMemo } from 'react';
import useSWR from 'swr';
import toast from 'react-hot-toast';
import { getAuth } from '@/hooks/useAuthStore';

interface PricingModalProps {
    isOpen: boolean;
    onClose: () => void;
}

interface Plan {
    id: string;
    name: string;
    price: number;
    currency: string;
    interval: string;
    features: string[];
}

export default function PricingModal({ isOpen, onClose }: PricingModalProps) {
    const [processing, setProcessing] = useState<string | null>(null);
    const { accessToken } = getAuth();
    const fetcher = (url: string) => fetch(url).then(res => res.json());
    // Use user-specific cache key to prevent data leakage between users
    const cacheKey = isOpen && accessToken ? `${process.env.NEXT_PUBLIC_API_URL}/api/payment/plans?user=${accessToken}` : null;
    const { data: plans, error, isLoading } = useSWR(
        cacheKey,
        fetcher
    );

    // ...existing code...

    const handleUpgrade = async (priceId: string) => {
        setProcessing(priceId);
        try {
            // Get token from Zustand auth store
            const { accessToken } = getAuth();
            if (!accessToken) {
                toast.error('Please login to upgrade');
                return;
            }

            const res = await fetch('http://localhost:8000/api/payment/create-checkout-session', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`
                },
                body: JSON.stringify({ priceId })
            });

            if (res.ok) {
                const data = await res.json();
                window.location.href = data.url;
            } else {
                const error = await res.json();
                toast.error(error.message || 'Failed to start checkout');
            }
        } catch (error) {
            console.error(error);
            toast.error('Something went wrong');
        } finally {
            setProcessing(null);
        }
    };

    if (!isOpen) return null;
    if (error) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
                <div className="relative bg-slate-900 border border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
                    <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                    <div className="text-center mb-8">
                        <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
                            Upgrade to Pro
                        </h2>
                        <p className="text-slate-400 mt-2">Unlock unlimited potential and premium features.</p>
                    </div>
                    <div className="flex justify-center py-12">
                        <span className="text-red-500">Failed to load plans.</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-slate-900 border border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                <div className="text-center mb-8">
                    <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
                        Upgrade to Pro
                    </h2>
                    <p className="text-slate-400 mt-2">Unlock unlimited potential and premium features.</p>
                </div>

                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-indigo-500"></div>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-3 gap-6">
                        {plans?.map((plan: Plan) => {
                            const memoizedFeatures = useMemo(() => plan.features, [plan.features]);
                            return (
                                <div key={plan.id} className="bg-slate-950/50 border border-slate-800 rounded-xl p-6 flex flex-col hover:border-indigo-500/50 transition-all hover:shadow-[0_0_20px_rgba(99,102,241,0.1)] relative overflow-hidden group">
                                    {plan.interval === 'lifetime' && (
                                        <div className="absolute top-0 right-0 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-bold px-2 py-1 rounded-bl-lg">
                                            BEST VALUE
                                        </div>
                                    )}
                                    <h3 className="text-lg font-semibold text-slate-200">{plan.name}</h3>
                                    <div className="mt-4 mb-6">
                                        <span className="text-3xl font-bold text-white">
                                            ${plan.price / 100}
                                        </span>
                                        {plan.interval !== 'lifetime' && (
                                            <span className="text-slate-500 text-sm">/{plan.interval}</span>
                                        )}
                                    </div>
                                    <ul className="space-y-3 mb-8 flex-1">
                                        {memoizedFeatures.map((feature: string, i: number) => (
                                            <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                                                <svg className="w-5 h-5 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                </svg>
                                                {feature}
                                            </li>
                                        ))}
                                    </ul>
                                    <button
                                        onClick={() => handleUpgrade(plan.id)}
                                        disabled={!!processing}
                                        className={`w-full py-3 rounded-lg font-medium transition-all ${plan.interval === 'year'
                                            ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-lg shadow-indigo-500/25'
                                            : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                                            }`}
                                    >
                                        {processing === plan.id ? 'Processing...' : 'Get Started'}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
