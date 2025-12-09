'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminStore } from '@/hooks/useAdminStore';
import { API_BASE_URL } from '@/lib/api';

interface User {
    _id: string;
    email: string;
    name: string;
    createdAt: string;
}

export default function UsersPage() {
    const router = useRouter();
    const { accessToken, clearTokens } = useAdminStore();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [isHydrated, setIsHydrated] = useState(false);

    useEffect(() => {
        setIsHydrated(true);
    }, []);

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        try {
            console.log('[ADMIN] Fetching users...', { page, search, accessToken: accessToken ? 'present' : 'missing' });
            const res = await fetch(
                `${API_BASE_URL}/api/admin/users?page=${page}&limit=10&search=${search}`,
                {
                    headers: { 'Authorization': `Bearer ${accessToken}` },
                }
            );

            console.log('[ADMIN] Users response status:', res.status);

            if (res.status === 401 || res.status === 403) {
                console.warn('[ADMIN] Users request unauthorized – clearing admin session');
                clearTokens();
                alert('Your admin session has expired. Please log in again.');
                router.push('/admin/login');
                return;
            }

            if (res.ok) {
                const data = await res.json();
                console.log('[ADMIN] Users data received:', data);
                setUsers(data.users);
                setTotalPages(data.totalPages);
            } else {
                const errorData = await res.text();
                console.error('[ADMIN] Failed to fetch users:', res.status, errorData);
                alert(`Failed to fetch users: ${res.status} - ${errorData}`);
            }
        } catch (error) {
            console.error('[ADMIN] Failed to fetch users (exception):', error);
            alert(`Error fetching users: ${error}`);
        } finally {
            setLoading(false);
        }
    }, [accessToken, clearTokens, page, router, search]);
    useEffect(() => {
        if (isHydrated && accessToken) {
            fetchUsers();
        }
    }, [accessToken, fetchUsers, isHydrated]);
    const handleDelete = async (userId: string) => {
        if (!confirm('Are you sure you want to delete this user? This will also delete all their ideas and chat history.')) {
            return;
        }

        setDeleting(userId);
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${accessToken}` },
            });

            if (res.ok) {
                fetchUsers();
            } else {
                alert('Failed to delete user');
            }
        } catch (error) {
            console.error('Failed to delete user:', error);
            alert('Failed to delete user');
        } finally {
            setDeleting(null);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">User Management</h1>
                    <p className="text-sm md:text-base text-gray-400">Manage all registered users</p>
                </div>
            </div>

            {/* Search */}
            <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-xl p-4">
                <div className="flex items-center gap-3">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Search by email or name..."
                        className="flex-1 bg-transparent text-white placeholder-gray-500 focus:outline-none"
                    />
                </div>
            </div>

            {/* Users Table */}
            <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-xl overflow-hidden">
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <svg className="animate-spin h-8 w-8 text-purple-500" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    </div>
                ) : users.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-gray-400">No users found</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-white/5 border-b border-white/10">
                                <tr>
                                    <th className="px-3 md:px-6 py-3 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-300">Name</th>
                                    <th className="px-3 md:px-6 py-3 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-300">Email</th>
                                    <th className="px-3 md:px-6 py-3 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-300 hidden sm:table-cell">Joined</th>
                                    <th className="px-3 md:px-6 py-3 md:py-4 text-right text-xs md:text-sm font-semibold text-gray-300">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/10">
                                {users.map((user) => (
                                    <tr key={user._id} className="hover:bg-white/5 transition-colors">
                                        <td className="px-3 md:px-6 py-3 md:py-4">
                                            <p className="text-white font-medium text-sm md:text-base">{user.name}</p>
                                        </td>
                                        <td className="px-3 md:px-6 py-3 md:py-4">
                                            <p className="text-gray-300 text-xs md:text-sm truncate max-w-[120px] sm:max-w-none">{user.email}</p>
                                        </td>
                                        <td className="px-3 md:px-6 py-3 md:py-4 hidden sm:table-cell">
                                            <p className="text-gray-400 text-xs md:text-sm">
                                                {new Date(user.createdAt).toLocaleDateString()}
                                            </p>
                                        </td>
                                        <td className="px-3 md:px-6 py-3 md:py-4 text-right">
                                            <button
                                                onClick={() => handleDelete(user._id)}
                                                disabled={deleting === user._id}
                                                className="px-2 md:px-3 py-1 md:py-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-300 rounded-lg transition-all text-xs md:text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {deleting === user._id ? 'Deleting...' : 'Delete'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                    <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Previous
                    </button>
                    <span className="text-gray-300 px-4">
                        Page {page} of {totalPages}
                    </span>
                    <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Next
                    </button>
                </div>
            )}
        </div>
    );
}
