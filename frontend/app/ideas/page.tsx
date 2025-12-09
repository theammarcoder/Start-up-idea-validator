"use client"
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { apiFetch } from '../../lib/api'
import { useAuthStore } from '../../hooks/useAuthStore'
import DashboardLayout from '../../components/DashboardLayout'
import dynamic from 'next/dynamic'
import { useCallback } from 'react'

const ConfirmModal = dynamic(() => import('../../components/ConfirmModal'), { ssr: false })

interface Idea {
  _id: string
  title: string
  ideaText: string
  feasibilityScore: number
  createdAt: number
  analysisReport?: any
}

export default function IdeasPage() {
  const router = useRouter()
  const { accessToken } = useAuthStore()
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isHydrated, setIsHydrated] = useState(false)

  useEffect(() => {
    setIsHydrated(true)
  }, [])

  useEffect(() => {
    if (!isHydrated) return
    // Clear ideas when token changes (user login/logout)
    setIdeas([])
    setError(null)
    if (!accessToken) {
      router.push('/login')
      return
    }
    fetchIdeas()
  }, [accessToken, router, isHydrated])

  const fetchIdeas = async () => {
    try {
      setLoading(true)
      const response = await apiFetch('/api/ideas')
      if (!response.ok) throw new Error('Failed to fetch ideas')
      const data = await response.json()
      // Support multiple possible API response shapes: { ideas: [] }, { items: [] }, or a bare array
      const ideasFromResponse = Array.isArray(data)
        ? data
        : data.ideas || data.items || []
      setIdeas(ideasFromResponse)
      setError(null)
    } catch (err: any) {
      setError(err.message || 'Failed to load ideas')
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getScoreColor = (score: number) => {
    if (score >= 70) return 'from-green-500 to-emerald-500'
    if (score >= 50) return 'from-yellow-500 to-orange-500'
    return 'from-red-500 to-pink-500'
  }

  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'Highly Feasible'
    if (score >= 70) return 'Feasible'
    if (score >= 50) return 'Moderately Feasible'
    return 'Challenging'
  }

  const getScoreIcon = (score: number) => {
    if (score >= 70) return 'ðŸŒŸ'
    if (score >= 50) return 'âš ï¸'
    return 'âŒ'
  }

  const filteredIdeas = ideas.filter((idea) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      idea.title.toLowerCase().includes(q) ||
      idea.ideaText.toLowerCase().includes(q)
    )
  })

  const deleteIdea = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    // open confirm modal instead of native confirm
    setPendingDeleteId(id)
    setConfirmOpen(true)
  }

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const handleConfirmDelete = useCallback(async () => {
    const id = pendingDeleteId
    setConfirmOpen(false)
    setPendingDeleteId(null)
    if (!id) return
    try {
      const response = await apiFetch(`/api/ideas/${id}`, { method: 'DELETE' })
      if (response.ok) {
        setIdeas(prev => prev.filter(i => i._id !== id))
      } else {
        setError('Failed to delete idea')
      }
    } catch (err) {
      setError('Failed to delete idea')
    }
  }, [pendingDeleteId])

  const handleCancelDelete = useCallback(() => {
    setConfirmOpen(false)
    setPendingDeleteId(null)
  }, [])

  if (!accessToken) return null

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-8 py-8"
        >
          {/* Enhanced Header */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h1 className="text-5xl md:text-6xl font-extrabold bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 bg-clip-text text-transparent mb-3">
                My Ideas
              </h1>
              <p className="text-lg md:text-xl text-gray-600 dark:text-gray-400">
                View and manage all your validated startup ideas
              </p>
            </div>
              <div className="flex flex-col md:flex-row items-stretch gap-4 w-full md:w-auto">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="w-full md:w-auto md:ml-4 flex justify-end">
                  <Link
                    href="/chat"
                    className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 text-white font-bold text-lg shadow-xl hover:shadow-2xl transition-all duration-300 group"
                  >
                    <svg className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <span>New Idea</span>
                  </Link>
                </motion.div>
              </div>
          </div>

          {/* Stats Bar */}
          {!loading && ideas.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-6"
            >
              <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-950/40 dark:to-indigo-900/40 rounded-2xl p-6 border-2 border-indigo-200 dark:border-indigo-800">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300 mb-1">Total Ideas</p>
                    <p className="text-3xl font-extrabold text-indigo-900 dark:text-indigo-100">{ideas.length}</p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-indigo-500 flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                </div>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/40 dark:to-green-900/40 rounded-2xl p-6 border-2 border-green-200 dark:border-green-800">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-green-700 dark:text-green-300 mb-1">High Score Ideas</p>
                    <p className="text-3xl font-extrabold text-green-900 dark:text-green-100">
                      {ideas.filter(i => i.feasibilityScore >= 70).length}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-green-500 flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/40 dark:to-purple-900/40 rounded-2xl p-6 border-2 border-purple-200 dark:border-purple-800">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-purple-700 dark:text-purple-300 mb-1">Average Score</p>
                    <p className="text-3xl font-extrabold text-purple-900 dark:text-purple-100">
                      {Math.round(ideas.reduce((acc, i) => acc + i.feasibilityScore, 0) / ideas.length)}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-purple-500 flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Enhanced Loading State */}
          {loading && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-slate-900/90 dark:bg-slate-950/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-slate-700/80 dark:border-slate-800 p-6 space-y-4"
                >
                  <div className="h-6 rounded-xl w-3/4 bg-slate-700 dark:bg-slate-800 animate-pulse" />
                  <div className="h-4 rounded w-full bg-slate-700 dark:bg-slate-800 animate-pulse" />
                  <div className="h-4 rounded w-5/6 bg-slate-700 dark:bg-slate-800 animate-pulse" />
                  <div className="h-8 rounded-xl w-1/3 bg-slate-700 dark:bg-slate-800 animate-pulse mt-4" />
                </motion.div>
              ))}
            </div>
          )}

          {/* Enhanced Error State */}
          {error && !loading && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="p-6 rounded-2xl bg-red-50 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-800 shadow-lg"
            >
              <div className="flex items-center gap-3">
                <svg className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <p className="text-sm font-medium text-red-800 dark:text-red-300">{error}</p>
              </div>
            </motion.div>
          )}

          {/* Enhanced Ideas Grid */}
          {!loading && !error && (
            <>
              {ideas.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-20 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl rounded-3xl shadow-2xl border-2 border-gray-200/50 dark:border-gray-800/50"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: "spring" }}
                    className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 flex items-center justify-center"
                  >
                    <svg className="w-12 h-12 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </motion.div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-3">No ideas yet</h3>
                  <p className="text-lg text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto">
                    Start validating your startup ideas to see them here. Get AI-powered analysis and insights!
                  </p>
                  <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    <Link
                      href="/chat"
                      className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 text-white font-bold text-lg shadow-xl hover:shadow-2xl transition-all duration-300 group"
                    >
                      <svg className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      <span>Validate Your First Idea</span>
                    </Link>
                  </motion.div>
                </motion.div>
              ) : filteredIdeas.length === 0 ? (
                <div className="text-center py-12 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl rounded-3xl shadow-2xl border-2 border-gray-200/50 dark:border-gray-800/50">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">No ideas match your search</h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm max-w-md mx-auto">
                    Try a different keyword or clear the search box to see all ideas.
                  </p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredIdeas.map((idea, index) => (
                    <motion.div
                      key={idea._id}
                      initial={{ opacity: 0, y: 30, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ delay: index * 0.05, duration: 0.4 }}
                      whileHover={{ y: -8, scale: 1.02 }}
                      className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl rounded-3xl shadow-xl border-2 border-gray-200/50 dark:border-gray-800/50 p-6 cursor-pointer group hover:shadow-2xl transition-all duration-300 relative"
                      onClick={() => router.push(`/ideas/${idea._id}`)}
                    >
                      {/* Delete Button */}
                      <button
                        onClick={(e) => deleteIdea(idea._id, e)}
                        className="absolute top-4 right-4 p-2 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-200 dark:hover:bg-red-900/50"
                        title="Delete Idea"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>

                      {/* Score Badge */}
                      <div className="flex items-center justify-between mb-4">
                        <div className={`px-4 py-2 rounded-2xl bg-gradient-to-r ${getScoreColor(idea.feasibilityScore)} text-white font-bold text-lg shadow-lg`}>
                          {idea.feasibilityScore}
                        </div>
                        <span className="text-2xl">{getScoreIcon(idea.feasibilityScore)}</span>
                      </div>

                      {/* Title */}
                      <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2 mb-3 min-h-[3.5rem] pr-8">
                        {idea.title}
                      </h3>

                      {/* Description */}
                      <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-3 min-h-[4rem]">
                        {idea.ideaText}
                      </p>

                      {/* Footer */}
                      <div className="pt-4 border-t-2 border-gray-200 dark:border-gray-700">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span>{formatDate(idea.createdAt)}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400 group-hover:gap-3 transition-all">
                            <span>{getScoreLabel(idea.feasibilityScore)}</span>
                            <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </>
          )}
        </motion.div>
      </div>
      <ConfirmModal isOpen={confirmOpen} title="Delete idea" message={'Do you want to delete this?'} confirmLabel="Delete" cancelLabel="Cancel" onConfirm={handleConfirmDelete} onCancel={handleCancelDelete} />
    </DashboardLayout>
  )
}