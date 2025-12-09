'use client';

import { useState, useEffect } from 'react';
import { useAdminStore } from '@/hooks/useAdminStore';
import toast from 'react-hot-toast';

export default function StripeSettingsPage() {
    const { accessToken } = useAdminStore();
    const [keys, setKeys] = useState({
        publicKey: '',
        secretKey: '',
        webhookSecret: ''
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showSecretKey, setShowSecretKey] = useState(false);
    const [showWebhookSecret, setShowWebhookSecret] = useState(false);

    useEffect(() => {
        const loadSettings = async () => {
            if (accessToken) {
                try {
                    setLoading(true);
                    const res = await fetch('http://localhost:8000/api/payment/settings', {
                        headers: { Authorization: `Bearer ${accessToken}` }
                    });
                    if (res.ok) {
                        const data = await res.json();
                        setKeys({
                            publicKey: data.publicKey || '',
                            secretKey: data.secretKey || '',
                            webhookSecret: data.webhookSecret || ''
                        });
                    } else {
                        throw new Error('Failed to fetch settings');
                    }
                } catch (error) {
                    console.error('Failed to fetch settings', error);
                    toast.error('Failed to load Stripe settings');
                } finally {
                    setLoading(false);
                }
            }
        };
        loadSettings();
    }, [accessToken]);

    const validateKeys = () => {
        if (!keys.publicKey.trim() || !keys.secretKey.trim()) {
            toast.error('Public Key and Secret Key are required');
            return false;
        }
        if (!keys.publicKey.startsWith('pk_')) {
            toast.error('Invalid Public Key format. Must start with pk_');
            return false;
        }
        if (!keys.secretKey.startsWith('sk_')) {
            toast.error('Invalid Secret Key format. Must start with sk_');
            return false;
        }
        if (keys.webhookSecret && !keys.webhookSecret.startsWith('whsec_')) {
            toast.error('Invalid Webhook Secret format. Must start with whsec_');
            return false;
        }
        return true;
    };

    const handleSave = async () => {
        if (!validateKeys()) return;

        setSaving(true);
        try {
            const res = await fetch('http://localhost:8000/api/payment/settings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${accessToken}`
                },
                body: JSON.stringify({
                    stripe_public_key: keys.publicKey,
                    stripe_secret_key: keys.secretKey,
                    stripe_webhook_secret: keys.webhookSecret
                })
            });

            if (res.ok) {
                toast.success('Stripe settings updated successfully');
            } else {
                const error = await res.json();
                throw new Error(error.message || 'Failed to update settings');
            }
        } catch (error) {
            console.error('Error saving settings:', error);
            toast.error(error instanceof Error ? error.message : 'Failed to save settings');
        } finally {
            setSaving(false);
        }
    };

    const handleChange = (field: string, value: string) => {
        setKeys(prev => ({ ...prev, [field]: value }));
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-white mb-2">Stripe Settings</h1>
                <p className="text-slate-400">Configure your Stripe API keys for payment processing</p>
            </div>

            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Settings Form */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Public Key */}
                    <div className="rounded-lg border border-slate-700 bg-slate-900/50 p-6">
                        <label className="block text-sm font-semibold text-white mb-3">
                            Publishable Key
                        </label>
                        <input
                            type="text"
                            value={keys.publicKey}
                            onChange={(e) => handleChange('publicKey', e.target.value)}
                            placeholder="pk_test_..."
                            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                        />
                        <p className="text-xs text-slate-400 mt-2">
                            Your public API key starting with <span className="font-mono text-indigo-400">pk_</span>
                        </p>
                    </div>

                    {/* Secret Key */}
                    <div className="rounded-lg border border-slate-700 bg-slate-900/50 p-6">
                        <div className="flex items-center justify-between mb-3">
                            <label className="block text-sm font-semibold text-white">
                                Secret Key
                            </label>
                            <button
                                onClick={() => setShowSecretKey(!showSecretKey)}
                                className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                            >
                                {showSecretKey ? 'Hide' : 'Show'}
                            </button>
                        </div>
                        <input
                            type={showSecretKey ? 'text' : 'password'}
                            value={keys.secretKey}
                            onChange={(e) => handleChange('secretKey', e.target.value)}
                            placeholder="sk_test_..."
                            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                        />
                        <p className="text-xs text-slate-400 mt-2">
                            Your secret API key starting with <span className="font-mono text-indigo-400">sk_</span>
                        </p>
                    </div>

                    {/* Webhook Secret */}
                    <div className="rounded-lg border border-slate-700 bg-slate-900/50 p-6">
                        <div className="flex items-center justify-between mb-3">
                            <label className="block text-sm font-semibold text-white">
                                Webhook Signing Secret <span className="text-slate-500">(Optional)</span>
                            </label>
                            <button
                                onClick={() => setShowWebhookSecret(!showWebhookSecret)}
                                className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                            >
                                {showWebhookSecret ? 'Hide' : 'Show'}
                            </button>
                        </div>
                        <input
                            type={showWebhookSecret ? 'text' : 'password'}
                            value={keys.webhookSecret}
                            onChange={(e) => handleChange('webhookSecret', e.target.value)}
                            placeholder="whsec_test_..."
                            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                        />
                        <p className="text-xs text-slate-400 mt-2">
                            Your webhook signing secret starting with <span className="font-mono text-indigo-400">whsec_</span>
                        </p>
                    </div>

                    {/* Save Button */}
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="w-full px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-all shadow-lg"
                    >
                        {saving ? (
                            <span className="flex items-center justify-center gap-2">
                                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                </svg>
                                Saving...
                            </span>
                        ) : (
                            'Save Settings'
                        )}
                    </button>
                </div>

                {/* Info Cards */}
                <div className="space-y-4">
                    {/* Test Mode Info */}
                    <div className="rounded-lg border border-amber-700/50 bg-amber-500/10 p-4">
                        <div className="flex gap-3">
                            <div className="flex-shrink-0">
                                <svg className="h-5 w-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold text-amber-200 mb-1">Test Mode</h3>
                                <p className="text-xs text-amber-100">
                                    Always start with test keys (pk_test_ and sk_test_). Don&apos;t use live keys until you&apos;ve thoroughly tested the payment flow.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Security Info */}
                    <div className="rounded-lg border border-blue-700/50 bg-blue-500/10 p-4">
                        <div className="flex gap-3">
                            <div className="flex-shrink-0">
                                <svg className="h-5 w-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold text-blue-200 mb-1">Security</h3>
                                <p className="text-xs text-blue-100">
                                    Never share your secret key or webhook secret. Keep them confidential and rotate them regularly.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Webhook Info */}
                    <div className="rounded-lg border border-green-700/50 bg-green-500/10 p-4">
                        <div className="flex gap-3">
                            <div className="flex-shrink-0">
                                <svg className="h-5 w-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold text-green-200 mb-1">Webhooks</h3>
                                <p className="text-xs text-green-100">
                                    Set up webhooks in your Stripe dashboard to receive real-time payment notifications.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Get Keys Info */}
                    <div className="rounded-lg border border-slate-700 bg-slate-900/50 p-4">
                        <h3 className="text-sm font-semibold text-white mb-2">Get Your Keys</h3>
                        <p className="text-xs text-slate-400 mb-3">
                            Visit the Stripe API Keys page to get your credentials:
                        </p>
                        <a
                            href="https://dashboard.stripe.com/apikeys"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-3 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/50 rounded text-sm text-indigo-400 hover:text-indigo-300 transition-all"
                        >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                            Stripe Dashboard
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}
