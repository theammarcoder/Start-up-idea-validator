'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminStore } from '@/hooks/useAdminStore';
import { API_BASE_URL } from '@/lib/api';

interface ChatSession {
    sessionId: string;
    messageCount: number;
    lastMessage: string;
    userId: string;
    userEmail?: string;
    userName?: string;
}

interface ChatMessage {
    _id: string;
    role: string;
    content: string;
    timestamp: string;
}

export default function ChatsPage() {
    const router = useRouter();
    const { accessToken, clearTokens } = useAdminStore();
    const [sessions, setSessions] = useState<ChatSession[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [selectedSession, setSelectedSession] = useState<string | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [isHydrated, setIsHydrated] = useState(false);

    useEffect(() => {
        setIsHydrated(true);
    }, []);

    const fetchSessions = useCallback(async () => {
        setLoading(true);
        try {
            console.log('[ADMIN] Fetching chat sessions...', { page, accessToken: accessToken ? 'present' : 'missing' });
            const res = await fetch(
                `${API_BASE_URL}/api/admin/chats?page=${page}&limit=10`,
                {
                    headers: { 'Authorization': `Bearer ${accessToken}` },
                }
            );

            console.log('[ADMIN] Chats response status:', res.status);

            if (res.status === 401 || res.status === 403) {
                console.warn('[ADMIN] Chats request unauthorized – clearing admin session');
                clearTokens();
                alert('Your admin session has expired. Please log in again.');
                router.push('/admin/login');
                return;
            }

            if (res.ok) {
                const data = await res.json();
                console.log('[ADMIN] Chats data received:', data);
                setSessions(data.sessions);
                setTotalPages(data.totalPages);
            } else {
                const errorData = await res.text();
                console.error('[ADMIN] Failed to fetch sessions:', res.status, errorData);
                alert(`Failed to fetch chat sessions: ${res.status} - ${errorData}`);
            }
        } catch (error) {
            console.error('[ADMIN] Failed to fetch sessions (exception):', error);
            alert(`Error fetching chat sessions: ${error}`);
        } finally {
            setLoading(false);
        }
    }, [accessToken, clearTokens, page, router]);

    const fetchMessages = useCallback(async (sessionId: string) => {
        setLoadingMessages(true);
        try {
            const res = await fetch(
                `${API_BASE_URL}/api/admin/chats/${sessionId}/messages`,
                {
                    headers: { 'Authorization': `Bearer ${accessToken}` },
                }
            );

            if (res.ok) {
                const data = await res.json();
                setMessages(data.messages);
            }
        } catch (error) {
            console.error('Failed to fetch messages:', error);
        } finally {
            setLoadingMessages(false);
        }
    }, [accessToken]);

    useEffect(() => {
        if (isHydrated && accessToken) {
            fetchSessions();
        }
    }, [accessToken, fetchSessions, isHydrated]);
    const handleDelete = async (sessionId: string) => {
        if (!confirm('Are you sure you want to delete this chat session?')) {
            return;
        }

        setDeleting(sessionId);
        try {
            const res = await fetch(`${API_BASE_URL}/api/admin/chats/${sessionId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${accessToken}` },
            });

            if (res.ok) {
                fetchSessions();
                if (selectedSession === sessionId) {
                    setSelectedSession(null);
                }
            } else {
                alert('Failed to delete chat session');
            }
        } catch (error) {
            console.error('Failed to delete session:', error);
            alert('Failed to delete chat session');
        } finally {
            setDeleting(null);
        }
    };

    const handleViewMessages = (sessionId: string) => {
        setSelectedSession(sessionId);
        fetchMessages(sessionId);
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Chat History</h1>
                    <p className="text-sm md:text-base text-gray-400">View and manage all chat sessions</p>
                </div>
            </div>

            {/* Sessions Table */}
            <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-xl overflow-hidden">
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <svg className="animate-spin h-8 w-8 text-purple-500" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    </div>
                ) : sessions.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-gray-400">No chat sessions found</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-white/5 border-b border-white/10">
                                <tr>
                                    <th className="px-3 md:px-6 py-3 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-300">Session ID</th>
                                    <th className="px-3 md:px-6 py-3 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-300 hidden sm:table-cell">User</th>
                                    <th className="px-3 md:px-6 py-3 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-300">Messages</th>
                                    <th className="px-3 md:px-6 py-3 md:py-4 text-left text-xs md:text-sm font-semibold text-gray-300 hidden lg:table-cell">Last Activity</th>
                                    <th className="px-3 md:px-6 py-3 md:py-4 text-right text-xs md:text-sm font-semibold text-gray-300">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/10">
                                {sessions.map((session) => (
                                    <tr key={session.sessionId} className="hover:bg-white/5 transition-colors">
                                        <td className="px-3 md:px-6 py-3 md:py-4">
                                            <p className="text-white font-mono text-xs md:text-sm">{session.sessionId.substring(0, 8)}...</p>
                                        </td>
                                        <td className="px-3 md:px-6 py-3 md:py-4 hidden sm:table-cell">
                                            <p className="text-gray-300 text-xs md:text-sm">{session.userName || 'Unknown'}</p>
                                            <p className="text-gray-500 text-xs truncate max-w-[120px]">{session.userEmail || ''}</p>
                                        </td>
                                        <td className="px-3 md:px-6 py-3 md:py-4">
                                            <p className="text-white font-semibold text-sm md:text-base">{session.messageCount}</p>
                                        </td>
                                        <td className="px-3 md:px-6 py-3 md:py-4 hidden lg:table-cell">
                                            <p className="text-gray-400 text-xs md:text-sm">
                                                {new Date(typeof session.lastMessage === 'number' ? session.lastMessage * 1000 : session.lastMessage).toLocaleString()}
                                            </p>
                                        </td>
                                        <td className="px-3 md:px-6 py-3 md:py-4 text-right">
                                            <div className="flex flex-col sm:flex-row items-end sm:items-center justify-end gap-1 sm:gap-2">
                                                <button
                                                    onClick={() => handleViewMessages(session.sessionId)}
                                                    className="px-3 py-2 md:px-3 md:py-1.5 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/50 text-blue-300 rounded-lg transition-all text-sm font-medium w-full sm:w-auto"
                                                >
                                                    View
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(session.sessionId)}
                                                    disabled={deleting === session.sessionId}
                                                    className="px-3 py-2 md:px-3 md:py-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-300 rounded-lg transition-all text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto"
                                                >
                                                    {deleting === session.sessionId ? 'Deleting...' : 'Delete'}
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

            {/* Messages Modal */}
            {selectedSession && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-slate-900 border border-white/20 rounded-xl max-w-4xl w-full max-h-[80vh] overflow-hidden flex flex-col">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-bold text-white">Chat Messages</h2>
                                <p className="text-gray-400 text-sm font-mono">{selectedSession}</p>
                            </div>
                            <button
                                onClick={() => setSelectedSession(null)}
                                className="text-gray-400 hover:text-white transition-colors"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6 space-y-4">
                            {loadingMessages ? (
                                <div className="flex items-center justify-center py-12">
                                    <svg className="animate-spin h-8 w-8 text-purple-500" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                </div>
                            ) : messages.length === 0 ? (
                                <p className="text-gray-400 text-center">No messages found</p>
                            ) : (
                                messages.map((msg) => (
                                    <div
                                        key={msg._id}
                                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                    >
                                        <div
                                            className={`max-w-[70%] rounded-lg p-4 ${msg.role === 'user'
                                                ? 'bg-purple-500/20 border border-purple-500/30'
                                                : 'bg-white/10 border border-white/20'
                                                }`}
                                        >
                                            <div className="flex items-center gap-2 mb-2">
                                                <span className={`text-xs font-semibold ${msg.role === 'user' ? 'text-purple-300' : 'text-blue-300'
                                                    }`}>
                                                    {msg.role === 'user' ? 'User' : 'Assistant'}
                                                </span>
                                                <span className="text-xs text-gray-500">
                                                    {new Date(typeof msg.timestamp === 'number' ? msg.timestamp * 1000 : msg.timestamp).toLocaleTimeString()}
                                                </span>
                                            </div>
                                            <p className="text-white whitespace-pre-wrap text-sm">{msg.content}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                        <div className="p-6 border-t border-white/10 flex justify-end">
                            <button
                                onClick={() => setSelectedSession(null)}
                                className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-lg transition-all"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
