'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminStore } from '@/hooks/useAdminStore';
import StatsCard from '@/components/StatsCard';

import UserGrowthChart from '@/components/UserGrowthChart';
import { API_BASE_URL } from '@/lib/api';

interface DashboardStats {
    totalUsers: number;
    totalIdeas: number;
    totalChats: number;
    recentUsers: number;
    recentIdeas: number;
}

export default function AdminDashboard() {
    const router = useRouter();
    const { accessToken, clearTokens } = useAdminStore();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [userGrowth, setUserGrowth] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isHydrated, setIsHydrated] = useState(false);

    // Wait for hydration
    useEffect(() => {
        setIsHydrated(true);
    }, []);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/api/admin/dashboard`, {
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                    },
                });

                if (res.status === 401 || res.status === 403) {
                    // Admin token is invalid or expired – clear it and force re-login
                    clearTokens();
                    router.push('/admin/login');
                    return;
                }

                if (res.ok) {
                    const data = await res.json();
                    setStats(data);
                } else {
                    console.error('Failed to fetch stats:', res.status, res.statusText);
                }

                // Fetch user growth
                const growthRes = await fetch(`${API_BASE_URL}/api/admin/stats/user-growth`, {
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                    },
                });

                if (growthRes.ok) {
                    const growthData = await growthRes.json();
                    setUserGrowth(growthData.data || []);
                }

            } catch (error) {
                console.error('Failed to fetch stats:', error);
            } finally {
                setLoading(false);
            }
        };

        if (isHydrated && accessToken) {
            fetchStats();
        } else if (isHydrated && !accessToken) {
            setLoading(false);
        }
    }, [accessToken, clearTokens, isHydrated, router]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="text-center">
                    <svg className="animate-spin h-12 w-12 text-purple-500 mx-auto mb-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="text-gray-400">Loading dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-white mb-2">Dashboard Overview</h1>
                <p className="text-gray-400">Monitor your platform’s performance and activity</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatsCard
                    title="Total Users"
                    value={stats?.totalUsers || 0}
                    icon="users"
                    color="purple"
                    trend={stats?.recentUsers ? {
                        value: Math.round((stats.recentUsers / (stats.totalUsers || 1)) * 100),
                        isPositive: true
                    } : undefined}
                />
                <StatsCard
                    title="Total Ideas"
                    value={stats?.totalIdeas || 0}
                    icon="ideas"
                    color="blue"
                    trend={stats?.recentIdeas ? {
                        value: Math.round((stats.recentIdeas / (stats.totalIdeas || 1)) * 100),
                        isPositive: true
                    } : undefined}
                />
                <StatsCard
                    title="Chat Messages"
                    value={stats?.totalChats || 0}
                    icon="chats"
                    color="green"
                />
                <StatsCard
                    title="Recent Activity"
                    value={`${(stats?.recentUsers || 0) + (stats?.recentIdeas || 0)}`}
                    icon="activity"
                    color="orange"
                />
            </div>

            {/* Recent Activity */}
            <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-xl p-6">
                <h2 className="text-xl font-bold text-white mb-4">Recent Activity (Last 7 Days)</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white/5 rounded-lg p-4">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                                <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                                </svg>
                            </div>
                            <div>
                                <p className="text-gray-400 text-sm">New Users</p>
                                <p className="text-2xl font-bold text-white">{stats?.recentUsers || 0}</p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white/5 rounded-lg p-4">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                                <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                            </div>
                            <div>
                                <p className="text-gray-400 text-sm">New Ideas</p>
                                <p className="text-2xl font-bold text-white">{stats?.recentIdeas || 0}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-xl p-6">
                <h2 className="text-xl font-bold text-white mb-4">Quick Actions</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <a
                        href="/admin/users"
                        className="flex items-center gap-3 p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all group"
                    >
                        <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center group-hover:bg-purple-500/30 transition-all">
                            <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-white font-semibold">Manage Users</p>
                            <p className="text-gray-400 text-sm">View and manage all users</p>
                        </div>
                    </a>
                    <a
                        href="/admin/ideas"
                        className="flex items-center gap-3 p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all group"
                    >
                        <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center group-hover:bg-blue-500/30 transition-all">
                            <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-white font-semibold">Manage Ideas</p>
                            <p className="text-gray-400 text-sm">View and manage all ideas</p>
                        </div>
                    </a>
                    <a
                        href="/admin/chats"
                        className="flex items-center gap-3 p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-all group"
                    >
                        <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center group-hover:bg-green-500/30 transition-all">
                            <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-white font-semibold">Chat History</p>
                            <p className="text-gray-400 text-sm">View all chat sessions</p>
                        </div>
                    </a>
                </div>
            </div>

            {/* User Growth Graph */}
            <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-xl p-6">
                <UserGrowthChart
                    data={userGrowth}
                    title="User Growth"
                    description="Total users over the last 30 days."
                />
            </div>
        </div >
    );
}
