'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAdminStore } from '@/hooks/useAdminStore';
import { useEffect, useState, Suspense } from 'react';
import dynamic from 'next/dynamic';

interface AdminNavProps {
    children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminNavProps) {
    const router = useRouter();
    const accessToken = useAdminStore(state => state.accessToken);
    const clearTokens = useAdminStore(state => state.clearTokens);
    const admin = useAdminStore(state => state.admin);
    const [isHydrated, setIsHydrated] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        setIsHydrated(true);
    }, []);

    useEffect(() => {
        if (isHydrated && !accessToken) {
            router.push('/admin/login');
        }
    }, [isHydrated, accessToken, router]);

    const handleLogout = () => {
        clearTokens();
        router.push('/admin/login');
    };

    if (!isHydrated) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-900">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
            </div>
        );
    }

    if (!accessToken) {
        return null; // Will redirect in useEffect
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white">
            {/* Top Bar */}
            <div className="bg-slate-950/90 backdrop-blur-lg border-b border-slate-800">
                <div className="px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-[0_0_24px_rgba(129,140,248,0.7)]">
                            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                        </div>
                        <div className="leading-tight">
                            <h1 className="text-sm sm:text-base font-semibold text-slate-50">Admin Panel</h1>
                            <p className="text-[11px] sm:text-xs text-slate-400">Startup Validator • Insights & moderation</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 sm:gap-4">
                        <div className="hidden xs:block text-right">
                            <p className="text-xs sm:text-sm font-medium text-slate-100 truncate max-w-[140px] sm:max-w-xs">{admin?.email}</p>
                            <p className="text-[11px] text-slate-400 capitalize">{admin?.role}</p>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-rose-600/10 hover:bg-rose-500/20 border border-rose-500/60 text-rose-100 text-xs sm:text-sm font-medium transition-all"
                        >
                            Logout
                        </button>
                        {/* Mobile hamburger menu */}
                        <button
                            type="button"
                            className="md:hidden inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900/80 p-2 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
                            onClick={() => setSidebarOpen((open) => !open)}
                            aria-label="Toggle admin navigation"
                        >
                            <svg
                                className="h-5 w-5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex">
                {/* Sidebar - desktop */}
                <div className="hidden md:block w-64 min-h-[calc(100vh-56px)] bg-slate-950/90 backdrop-blur-sm border-r border-slate-800 p-4 sm:p-6">
                    <nav className="space-y-1">
                        <NavLink href="/admin" icon="dashboard">
                            Dashboard
                        </NavLink>
                        <NavLink href="/admin/users" icon="users">
                            Users
                        </NavLink>
                        <NavLink href="/admin/ideas" icon="lightbulb">
                            Ideas
                        </NavLink>
                        <NavLink href="/admin/chats" icon="chat">
                            Chat History
                        </NavLink>
                        <NavLink href="/admin/stripe-settings" icon="settings">
                            Stripe Settings
                        </NavLink>
                    </nav>
                </div>

                {/* Sidebar drawer - mobile */}
                {sidebarOpen && (
                    <div className="md:hidden fixed inset-0 z-50 flex">
                        {/* Drawer - slides from left */}
                        <div className="w-64 max-w-[75%] bg-slate-950/95 backdrop-blur-lg border-r border-slate-800 p-4 flex flex-col gap-4 shadow-2xl animate-slide-in-left">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs uppercase tracking-[0.2em] text-slate-500">Navigation</span>
                                <button
                                    type="button"
                                    onClick={() => setSidebarOpen(false)}
                                    className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                                    aria-label="Close menu"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                            <nav className="space-y-1" onClick={() => setSidebarOpen(false)}>
                                <NavLink href="/admin" icon="dashboard">
                                    Dashboard
                                </NavLink>
                                <NavLink href="/admin/users" icon="users">
                                    Users
                                </NavLink>
                                <NavLink href="/admin/ideas" icon="lightbulb">
                                    Ideas
                                </NavLink>
                                <NavLink href="/admin/chats" icon="chat">
                                    Chat History
                                </NavLink>
                                <NavLink href="/admin/stripe-settings" icon="settings">
                                    Stripe Settings
                                </NavLink>
                            </nav>
                        </div>
                        {/* Overlay */}
                        <div
                            className="flex-1 bg-black/50 backdrop-blur-sm"
                            onClick={() => setSidebarOpen(false)}
                        />
                    </div>
                )}

                {/* Main Content - lazy loaded sections */}
                <div className="flex-1 px-4 sm:px-6 md:px-8 py-4 md:py-6">
                    <Suspense fallback={<div className="flex justify-center py-12"><div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-purple-500"></div></div>}>
                        {children}
                    </Suspense>
                </div>
            </div>
        </div>
    );
}

function NavLink({ href, icon, children }: { href: string; icon: string; children: React.ReactNode }) {
    const icons: Record<string, JSX.Element> = {
        dashboard: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
        ),
        users: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
        ),
        lightbulb: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
        ),
        chat: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
        ),
        settings: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
        )
    };

    return (
        <Link
            href={href}
            className="flex items-center gap-3 px-3 py-2.5 text-slate-300 hover:text-white hover:bg-slate-800/80 rounded-xl transition-all group text-sm"
        >
            <span className="text-slate-500 group-hover:text-indigo-400 transition-colors">
                {icons[icon]}
            </span>
            <span className="font-medium">{children}</span>
        </Link>
    );
}
