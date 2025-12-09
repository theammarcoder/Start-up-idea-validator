'use client';

import { useState, useEffect } from 'react';
import { useAdminStore } from '@/hooks/useAdminStore';
import toast from 'react-hot-toast';

export default function SettingsPage() {
    const { accessToken } = useAdminStore();
    const [keys, setKeys] = useState({ publicKey: '', secretKey: '', webhookSecret: '' });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
    const [showSecretKey, setShowSecretKey] = useState(false);
    const [showWebhookSecret, setShowWebhookSecret] = useState(false);

    useEffect(() => {
        if (accessToken) {
            fetchSettings();
        }
    }, [accessToken]);

    const fetchSettings = async () => {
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
                if (data.configured) {
                    toast.success('Settings loaded successfully');
                }
            } else {
                throw new Error('Failed to fetch settings');
            }
        } catch (error) {
            console.error('Failed to fetch settings', error);
            toast.error('Failed to load settings');
        } finally {
            setLoading(false);
        }
    };

    const validateKeys = () => {
        if (!keys.publicKey.trim()) {
            setMessage({ text: 'Public key is required', type: 'error' });
            return false;
        }
        if (!keys.secretKey.trim()) {
            setMessage({ text: 'Secret key is required', type: 'error' });
            return false;
        }
        if (!keys.publicKey.startsWith('pk_')) {
            setMessage({ text: 'Invalid public key format (must start with pk_)', type: 'error' });
            return false;
        }
        if (!keys.secretKey.startsWith('sk_')) {
            setMessage({ text: 'Invalid secret key format (must start with sk_)', type: 'error' });
            return false;
        }
        if (keys.webhookSecret && !keys.webhookSecret.startsWith('whsec_')) {
            setMessage({ text: 'Invalid webhook secret format (must start with whsec_)', type: 'error' });
            return false;
        }
        return true;
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage(null);

        if (!validateKeys()) {
            return;
        }

        setSaving(true);

        try {
            const res = await fetch('http://localhost:8000/api/payment/settings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${accessToken}`
                },
                body: JSON.stringify({
                    stripe_public_key: keys.publicKey.trim(),
                    stripe_secret_key: keys.secretKey.trim(),
                    stripe_webhook_secret: keys.webhookSecret.trim() || undefined
                })
            });

            if (res.ok) {
                setMessage({ text: 'Settings saved successfully!', type: 'success' });
                toast.success('Stripe settings updated');
                // Refresh to get fresh data
                setTimeout(() => fetchSettings(), 1000);
            } else {
                const err = await res.json();
                setMessage({ text: err.message || 'Failed to save', type: 'error' });
                toast.error(err.message || 'Failed to save settings');
            }
        } catch (error) {
            console.error('Save error:', error);
            setMessage({ text: 'An error occurred while saving', type: 'error' });
            toast.error('An error occurred while saving');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-100">Payment Settings</h2>
                    <p className="text-slate-400 text-sm mt-1">Manage Stripe payment gateway configuration</p>
                </div>
            </div>

            <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
                {loading ? (
                    <div className="flex justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
                    </div>
                ) : (
                    <form onSubmit={handleSave} className="space-y-6">
                        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 text-sm text-blue-300">
                            <p className="font-semibold mb-2">ℹ️ Getting Started</p>
                            <p>
                                Get your Stripe API keys from{' '}
                                <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                                    dashboard.stripe.com/apikeys
                                </a>
                                . Use test keys for development.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                    Stripe Public Key <span className="text-red-400">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={keys.publicKey}
                                    onChange={(e) => setKeys({ ...keys, publicKey: e.target.value })}
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all font-mono text-sm"
                                    placeholder="pk_test_..."
                                    disabled={saving}
                                />
                                <p className="text-xs text-slate-500 mt-1">Starts with pk_test_ or pk_live_</p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                    Stripe Secret Key <span className="text-red-400">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type={showSecretKey ? 'text' : 'password'}
                                        value={keys.secretKey}
                                        onChange={(e) => setKeys({ ...keys, secretKey: e.target.value })}
                                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 pr-10 text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all font-mono text-sm"
                                        placeholder="sk_test_..."
                                        disabled={saving}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowSecretKey(!showSecretKey)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-400"
                                    >
                                        {showSecretKey ? '🙈' : '👁️'}
                                    </button>
                                </div>
                                <p className="text-xs text-slate-500 mt-1">
                                    Starts with sk_test_ or sk_live_. Keep this secret!
                                </p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                    Stripe Webhook Secret <span className="text-slate-500">(Optional)</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type={showWebhookSecret ? 'text' : 'password'}
                                        value={keys.webhookSecret}
                                        onChange={(e) => setKeys({ ...keys, webhookSecret: e.target.value })}
                                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 pr-10 text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all font-mono text-sm"
                                        placeholder="whsec_test_..."
                                        disabled={saving}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowWebhookSecret(!showWebhookSecret)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-400"
                                    >
                                        {showWebhookSecret ? '🙈' : '👁️'}
                                    </button>
                                </div>
                                <p className="text-xs text-slate-500 mt-1">
                                    From Webhook Endpoints in Stripe Dashboard. Used for payment verification.
                                </p>
                            </div>
                        </div>

                        {message && (
                            <div className={`px-4 py-3 rounded-lg text-sm font-medium ${message.type === 'success'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                }`}>
                                {message.type === 'success' ? '✓' : '✕'} {message.text}
                            </div>
                        )}

                        <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
                            <button
                                type="button"
                                onClick={fetchSettings}
                                disabled={saving}
                                className="px-4 py-2 text-slate-400 hover:text-white transition-colors text-sm font-medium disabled:opacity-50"
                            >
                                Reset
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {saving ? (
                                    <>
                                        <div className="animate-spin h-4 w-4 border-2 border-white/30 border-t-white rounded-full"></div>
                                        Saving...
                                    </>
                                ) : (
                                    'Save Settings'
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>

            {/* Info Cards */}
            <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-slate-900/30 border border-slate-800 rounded-lg p-4">
                    <h3 className="font-semibold text-slate-200 mb-2">Test Mode</h3>
                    <p className="text-sm text-slate-400">
                        Use test API keys to safely test payments without processing real transactions.
                    </p>
                </div>
                <div className="bg-slate-900/30 border border-slate-800 rounded-lg p-4">
                    <h3 className="font-semibold text-slate-200 mb-2">Live Mode</h3>
                    <p className="text-sm text-slate-400">
                        Switch to live keys (pk_live_, sk_live_) to process real customer payments.
                    </p>
                </div>
            </div>
        </div>
    );
}
