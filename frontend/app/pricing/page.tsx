'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Suspense } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/hooks/useAuthStore';
import toast from 'react-hot-toast';

const PricingModal = dynamic(() => import('@/components/PricingModal'), {
  loading: () => <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-indigo-500"></div></div>,
  ssr: false,
});

interface Plan {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: string;
  features: string[];
}

export default function PricingPage() {
  const router = useRouter();
  const { user, accessToken } = useAuthStore();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPro, setIsPro] = useState(false);

  // Fetch subscription status
  useEffect(() => {
    if (!accessToken) {
      router.push('/login');
      return;
    }

    const fetchStatus = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/payment/subscription-status', {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        if (res.ok) {
          const data = await res.json();
          setIsPro(data.isPro);
        }
      } catch (err) {
        console.error('Failed to fetch subscription status:', err);
      }
    };

    fetchStatus();
  }, [accessToken, router]);

  // Fetch plans
  useEffect(() => {
    const fetchPlans = async () => {
      try {
        setLoading(true);
        const res = await fetch('http://localhost:8000/api/payment/plans');
        if (res.ok) {
          const data = await res.json();
          setPlans(data);
        } else {
          throw new Error('Failed to fetch plans');
        }
      } catch (err) {
        console.error('Error fetching plans:', err);
        toast.error('Failed to load pricing plans');
      } finally {
        setLoading(false);
      }
    };

    fetchPlans();
  }, []);

  const handleSelectPlan = async (planId: string) => {
    if (!accessToken) {
      router.push('/login');
      return;
    }

    setSelectedPlan(planId);
    setIsProcessing(true);

    try {
      // Create checkout session
      const res = await fetch('http://localhost:8000/api/payment/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({ priceId: planId })
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Failed to create checkout session');
      }

      const { url } = await res.json();
      if (url) {
        window.location.href = url;
      } else {
        throw new Error('No checkout URL received');
      }
    } catch (err) {
      console.error('Checkout error:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to process payment');
      setSelectedPlan(null);
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <div className="fixed top-0 left-0 right-0 z-40 border-b border-slate-800 bg-slate-950/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            ProValidator
          </Link>
        </div>
      </div>

      <div className="pt-20 pb-20">
        <div className="max-w-7xl mx-auto px-6">
          {/* Title Section */}
          <div className="text-center mb-16">
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">
              Simple, Transparent Pricing
            </h1>
            <p className="text-xl text-slate-400 max-w-2xl mx-auto">
              Choose the perfect plan for your startup validation needs. Start free or upgrade anytime.
            </p>
          </div>

          {/* Current Status */}
          {user && (
            <div className="mb-12 text-center">
              <p className="text-slate-400">
                Current Plan: <span className="font-semibold text-indigo-400">{isPro ? 'Pro' : 'Free'}</span>
              </p>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {/* Free Plan */}
              <div className="relative rounded-2xl border border-slate-700 bg-slate-900/50 backdrop-blur p-8 transition-all hover:border-slate-600">
                <h3 className="text-2xl font-bold text-white mb-2">Free Plan</h3>
                <p className="text-slate-400 mb-6">Perfect for getting started</p>

                <div className="mb-8">
                  <span className="text-5xl font-bold text-white">$0</span>
                  <span className="text-slate-400 ml-2">/ forever</span>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="flex items-start">
                    <svg className="w-5 h-5 text-emerald-400 mr-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-slate-300">Unlimited free prompts</span>
                  </div>
                  <div className="flex items-start">
                    <svg className="w-5 h-5 text-emerald-400 mr-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-slate-300">Flash model analysis</span>
                  </div>
                  <div className="flex items-start">
                    <svg className="w-5 h-5 text-emerald-400 mr-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-slate-300">Basic analytics</span>
                  </div>
                  <div className="flex items-start opacity-50">
                    <svg className="w-5 h-5 text-slate-500 mr-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                    <span className="text-slate-400">Pro model access</span>
                  </div>
                </div>

                {isPro ? (
                  <button disabled className="w-full py-3 bg-slate-700 text-slate-400 rounded-lg font-medium cursor-default">
                    Downgrade
                  </button>
                ) : (
                  <button disabled className="w-full py-3 bg-slate-800 text-slate-400 rounded-lg font-medium cursor-default">
                    Current Plan
                  </button>
                )}
              </div>

              {/* Pricing Plans */}
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className={`relative rounded-2xl border transition-all ${
                    plan.interval === 'lifetime'
                      ? 'border-purple-500 bg-gradient-to-br from-purple-900/20 to-slate-900/50 shadow-xl shadow-purple-500/20 scale-105'
                      : 'border-slate-700 bg-slate-900/50 hover:border-slate-600'
                  } backdrop-blur p-8`}
                >
                  {plan.interval === 'lifetime' && (
                    <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-1 rounded-full text-sm font-bold">
                      Best Value
                    </div>
                  )}

                  <h3 className="text-2xl font-bold text-white mb-2">{plan.name}</h3>
                  <p className="text-slate-400 mb-6">
                    {plan.interval === 'month'
                      ? 'Monthly billing'
                      : plan.interval === 'year'
                        ? 'Annual billing'
                        : 'One-time payment'}
                  </p>

                  <div className="mb-8">
                    <span className="text-5xl font-bold text-white">${(plan.price / 100).toFixed(2)}</span>
                    <span className="text-slate-400 ml-2">
                      {plan.interval === 'lifetime' ? 'one-time' : `/ ${plan.interval}`}
                    </span>
                  </div>

                  {plan.interval === 'year' && (
                    <p className="text-emerald-400 text-sm font-medium mb-6">Save $20/year vs monthly</p>
                  )}

                  <div className="space-y-4 mb-8">
                    {plan.features.map((feature, idx) => (
                      <div key={idx} className="flex items-start">
                        <svg className="w-5 h-5 text-emerald-400 mr-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        <span className="text-slate-300">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => handleSelectPlan(plan.id)}
                    disabled={isProcessing && selectedPlan === plan.id}
                    className={`w-full py-3 rounded-lg font-medium transition-all ${
                      plan.interval === 'lifetime'
                        ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-lg shadow-purple-500/25'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {isProcessing && selectedPlan === plan.id ? (
                      <span className="flex items-center justify-center">
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Processing...
                      </span>
                    ) : (
                      `Upgrade to ${plan.name.split(' ')[1]}`
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* FAQ Section */}
          <div className="mt-20 max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold text-white mb-12 text-center">Frequently Asked Questions</h2>

            <div className="space-y-6">
              <div className="rounded-lg border border-slate-700 bg-slate-900/30 p-6">
                <h3 className="font-semibold text-white mb-2">Can I cancel my subscription anytime?</h3>
                <p className="text-slate-400">Yes, you can cancel your subscription at any time. There are no long-term commitments or hidden fees.</p>
              </div>

              <div className="rounded-lg border border-slate-700 bg-slate-900/30 p-6">
                <h3 className="font-semibold text-white mb-2">What&apos;s the difference between Flash and Pro models?</h3>
                <p className="text-slate-400">The Pro model provides more in-depth analysis and uses more advanced AI capabilities, while Flash is faster for quick feedback.</p>
              </div>

              <div className="rounded-lg border border-slate-700 bg-slate-900/30 p-6">
                <h3 className="font-semibold text-white mb-2">Do you offer discounts for annual billing?</h3>
                <p className="text-slate-400">Yes! Our annual plan saves you $20 compared to paying monthly, which is a 17% discount.</p>
              </div>

              <div className="rounded-lg border border-slate-700 bg-slate-900/30 p-6">
                <h3 className="font-semibold text-white mb-2">What if I need more features?</h3>
                <p className="text-slate-400">Contact our support team at support@provalidator.com for enterprise plans and custom solutions.</p>
              </div>
            </div>
          </div>

          {/* CTA Section */}
          <div className="mt-20 text-center">
            <p className="text-slate-400 mb-4">Not ready to decide?</p>
            <Link
              href="/chat"
              className="inline-block px-8 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-all"
            >
              Try Free Plan Now
            </Link>
          </div>
                      {/* Lazy loaded PricingModal example (set isOpen/onClose as needed) */}
                      <Suspense fallback={<div className="flex justify-center py-12"><div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-indigo-500"></div></div>}>
                        <PricingModal isOpen={false} onClose={() => {}} />
                      </Suspense>
        </div>
      </div>
    </div>
  );
}
