'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminStore } from '@/hooks/useAdminStore';
import { API_BASE_URL } from '@/lib/api';

interface Idea {
    _id: string;
    title: string;
    description: string;
    userId: string;
    userEmail?: string;
    userName?: string;
    createdAt: string;
}

export default function IdeasPage() {
    const router = useRouter();
    const { accessToken, clearTokens } = useAdminStore();
    const [ideas, setIdeas] = useState<Idea[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null);
    const [isHydrated, setIsHydrated] = useState(false);

    useEffect(() => {
        setIsHydrated(true);
    }, []);

    const fetchIdeas = useCallback(async () => {
        setLoading(true);
        try {
            console.log('[ADMIN] Fetching ideas...', { page, search, accessToken: accessToken ? 'present' : 'missing' });
            const res = await fetch(
                `${API_BASE_URL}/api/admin/ideas?page=${page}&limit=10&search=${search}`,
                {
                    headers: { 'Authorization': `Bearer ${accessToken}` },
                }
            );

            console.log('[ADMIN] Ideas response status:', res.status);

            if (res.status === 401 || res.status === 403) {
                console.warn('[ADMIN] Ideas request unauthorized – clearing admin session');
                clearTokens();
                alert('Your admin session has expired. Please log in again.');
                router.push('/admin/login');
                return;
            }

            if (res.ok) {
                const data = await res.json();
                console.log('[ADMIN] Ideas data received:', data);
                setIdeas(data.ideas);
                setTotalPages(data.totalPages);
            } else {
                const errorData = await res.text();
                console.error('[ADMIN] Failed to fetch ideas:', res.status, errorData);
                alert(`Failed to fetch ideas: ${res.status} - ${errorData}`);
            }
        } catch (error) {
            console.error('[ADMIN] Failed to fetch ideas (exception):', error);
            alert(`Error fetching ideas: ${error}`);
        } finally {
            setLoading(false);
        }
    }, [accessToken, clearTokens, page, router, search]);
    useEffect(() => {
        if (isHydrated && accessToken) {
            fetchIdeas();
        }
    }, [accessToken, fetchIdeas, isHydrated]);

    const handleDelete = async (ideaId: string) => {
        if (!confirm('Are you sure you want to delete this idea?')) {
            return;
        }

        setDeleting(ideaId);
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/ideas/${ideaId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${accessToken}` },
            });

            if (res.ok) {
                fetchIdeas();
                setSelectedIdea(null);
            } else {
                alert('Failed to delete idea');
            }
        } catch (error) {
            console.error('Failed to delete idea:', error);
            alert('Failed to delete idea');
        } finally {
            setDeleting(null);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Ideas Management</h1>
                    <p className="text-sm md:text-base text-gray-400">View and manage all startup ideas</p>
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
                        placeholder="Search by title or description..."
                        className="flex-1 bg-transparent text-white placeholder-gray-500 focus:outline-none"
                    />
                </div>
            </div>

            {/* Ideas Table */}
            <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-xl overflow-hidden">
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <svg className="animate-spin h-8 w-8 text-purple-500" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    </div>
                ) : ideas.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-gray-400">No ideas found</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-white/5 border-b border-white/10">
                                <tr>
                                    <th className="px-3 md:px-6 py-3 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-300">Title</th>
                                    <th className="px-3 md:px-6 py-3 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-300 hidden sm:table-cell">User</th>
                                    <th className="px-3 md:px-6 py-3 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-300 hidden lg:table-cell">Created</th>
                                    <th className="px-3 md:px-6 py-3 md:py-4 text-right text-xs md:text-sm font-semibold text-gray-300">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/10">
                                {ideas.map((idea) => (
                                    <tr key={idea._id} className="hover:bg-white/5 transition-colors">
                                        <td className="px-3 md:px-6 py-3 md:py-4">
                                            <p className="text-white font-medium text-sm md:text-base">{idea.title}</p>
                                            <p className="text-gray-400 text-xs md:text-sm truncate max-w-[200px] md:max-w-md">
                                                {idea.description.substring(0, 80)}...
                                            </p>
                                        </td>
                                        <td className="px-3 md:px-6 py-3 md:py-4 hidden sm:table-cell">
                                            <p className="text-gray-300 text-xs md:text-sm">{idea.userName || 'Unknown'}</p>
                                            <p className="text-gray-500 text-xs truncate max-w-[120px]">{idea.userEmail || ''}</p>
                                        </td>
                                        <td className="px-3 md:px-6 py-3 md:py-4 hidden lg:table-cell">
                                            <p className="text-gray-400 text-xs md:text-sm">
                                                {new Date(idea.createdAt).toLocaleDateString()}
                                            </p>
                                        </td>
                                        <td className="px-3 md:px-6 py-3 md:py-4 text-right">
                                            <div className="flex flex-col sm:flex-row items-end sm:items-center justify-end gap-1 sm:gap-2">
                                                <button
                                                    onClick={() => setSelectedIdea(idea)}
                                                    className="px-2 md:px-3 py-1 md:py-1.5 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/50 text-blue-300 rounded-lg transition-all text-xs md:text-sm font-medium w-full sm:w-auto"
                                                >
                                                    View
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(idea._id)}
                                                    disabled={deleting === idea._id}
                                                    className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-300 rounded-lg transition-all text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    {deleting === idea._id ? 'Deleting...' : 'Delete'}
                                                </button>
                                            </div>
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

            {/* Idea Details Modal */}
            {selectedIdea && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-slate-900 border border-white/20 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <h2 className="text-2xl font-bold text-white">{selectedIdea.title}</h2>
                            <button
                                onClick={() => setSelectedIdea(null)}
                                className="text-gray-400 hover:text-white transition-colors"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <p className="text-gray-400 text-sm mb-1">User</p>
                                <p className="text-white">{selectedIdea.userName || 'Unknown'}</p>
                                <p className="text-gray-500 text-sm">{selectedIdea.userEmail || ''}</p>
                            </div>
                            <div>
                                <p className="text-gray-400 text-sm mb-1">Created</p>
                                <p className="text-white">{new Date(selectedIdea.createdAt).toLocaleString()}</p>
                            </div>
                            <div>
                                <p className="text-gray-400 text-sm mb-1">Description</p>
                                <p className="text-white whitespace-pre-wrap">{selectedIdea.description}</p>
                            </div>
                        </div>
                        <div className="p-6 border-t border-white/10 flex justify-end gap-3">
                            <button
                                onClick={() => setSelectedIdea(null)}
                                className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-lg transition-all"
                            >
                                Close
                            </button>
                            <button
                                onClick={() => handleDelete(selectedIdea._id)}
                                disabled={deleting === selectedIdea._id}
                                className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-300 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {deleting === selectedIdea._id ? 'Deleting...' : 'Delete Idea'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
