"use client"
import { useState, useEffect, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import { apiFetch } from '../../../lib/api'
import { useAuthStore } from '../../../hooks/useAuthStore'
import DashboardLayout from '../../../components/DashboardLayout'

interface Idea {
  _id: string
  title: string
  ideaText: string
  feasibilityScore: number
  createdAt: number
  analysisReport?: {
    sections?: Array<{ type: string; markdown: string }>
    markdown?: string
  }
  votes?: {
    up: number
    down: number
    score: number
    userVote: number
  }
}

export default function IdeaDetailPage() {
  const router = useRouter()
  const params = useParams()
  const { accessToken } = useAuthStore()
  const [idea, setIdea] = useState<Idea | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isHydrated, setIsHydrated] = useState(false)

  // Edit State
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editIdeaText, setEditIdeaText] = useState('')
  const [isUpdating, setIsUpdating] = useState(false)

  // Hydrate auth state from localStorage on mount
  useEffect(() => {
    setIsHydrated(true)
  }, [])

  const fetchIdea = useCallback(async () => {
    try {
      setLoading(true)
      const response = await apiFetch(`/api/ideas/${params.id}`)
      if (!response.ok) throw new Error('Failed to fetch idea')
      const data = await response.json()
      setIdea(data.idea)
      setEditTitle(data.idea.title)
      setEditIdeaText(data.idea.ideaText)
      setError(null)
    } catch (err: any) {
      setError(err.message || 'Failed to load idea')
    } finally {
      setLoading(false)
    }
  }, [params.id])

  useEffect(() => {
    if (!isHydrated) return
    if (!accessToken) {
      router.push('/login')
      return
    }
    fetchIdea()
  }, [accessToken, fetchIdea, isHydrated, router])
  const handleUpdate = async () => {
    if (!editTitle.trim() || !editIdeaText.trim()) {
      setError('Title and idea text are required')
      return
    }

    try {
      setIsUpdating(true)
      setError(null)

      const response = await apiFetch(`/api/ideas/${params.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editTitle,
          ideaText: editIdeaText,
          model: 'flash' // Default to flash for re-analysis
        })
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Failed to update idea')
      }

      const data = await response.json()
      setIdea(data.idea)
      setIsEditing(false)
    } catch (err: any) {
      setError(err.message || 'Failed to update idea')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleVote = async (voteValue: number) => {
    if (!idea) return

    // Optimistic update
    const previousIdea = { ...idea }
    const previousUserVote = idea.votes?.userVote || 0

    // If clicking same vote, toggle it off (0)
    const newVoteValue = previousUserVote === voteValue ? 0 : voteValue

    // Calculate new counts
    let newUp = idea.votes?.up || 0
    let newDown = idea.votes?.down || 0

    // Remove old vote
    if (previousUserVote === 1) newUp--
    if (previousUserVote === -1) newDown--

    // Add new vote
    if (newVoteValue === 1) newUp++
    if (newVoteValue === -1) newDown++

    setIdea({
      ...idea,
      votes: {
        up: newUp,
        down: newDown,
        score: newUp - newDown,
        userVote: newVoteValue
      }
    })

    try {
      const response = await apiFetch(`/api/ideas/${params.id}/vote`, {
        method: 'POST',
        body: JSON.stringify({ voteValue: newVoteValue })
      })

      if (!response.ok) {
        throw new Error('Failed to vote')
      }
    } catch (err) {
      // Revert on error
      setIdea(previousIdea)
      setError('Failed to submit vote')
    }
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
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

  if (!accessToken) return null

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-8"
        >
          {/* Back Button */}
          <Link
            href="/ideas"
            className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors font-medium group"
          >
            <svg className="w-5 h-5 transform group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Ideas
          </Link>

          {/* Loading State */}
          {loading && (
            <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl rounded-[2rem] shadow-xl border border-gray-200/50 dark:border-gray-800/50 p-8 animate-pulse space-y-6">
              <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-xl w-3/4"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
              <div className="grid grid-cols-3 gap-4 mt-8">
                <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded-2xl"></div>
                <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded-2xl"></div>
                <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded-2xl"></div>
              </div>
            </div>
          )}

          {/* Error State */}
          {error && !loading && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 rounded-2xl bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 shadow-lg"
            >
              <div className="flex items-center gap-3">
                <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="font-medium text-red-800 dark:text-red-300">{error}</p>
              </div>
            </motion.div>
          )}

          {/* Idea Detail */}
          {idea && !loading && (
            <div className="space-y-8">
              {/* Header Card */}
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-[2.5rem] opacity-20 group-hover:opacity-30 blur-xl transition duration-500"></div>
                <div className="relative bg-white/90 dark:bg-gray-900/90 backdrop-blur-2xl rounded-[2rem] shadow-2xl border border-white/20 dark:border-gray-700/30 p-8 md:p-10">
                  <div className="flex flex-col md:flex-row items-start justify-between gap-6 mb-8">
                    <div className="flex-1 w-full">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full text-3xl md:text-4xl font-black text-gray-900 dark:text-gray-100 mb-4 bg-transparent border-b-2 border-indigo-500 focus:outline-none focus:border-purple-500 transition-colors placeholder-gray-400"
                          placeholder="Idea Title"
                        />
                      ) : (
                        <h1 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-gray-100 mb-4 leading-tight">
                          {idea.title}
                        </h1>
                      )}

                      {/* Meta Info */}
                      <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                        <span className="flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          {formatDate(idea.createdAt)}
                        </span>
                        <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full ${idea.feasibilityScore >= 70 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                            idea.feasibilityScore >= 50 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                              'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          }`}>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          {getScoreLabel(idea.feasibilityScore)}
                        </span>
                      </div>
                    </div>

                    {/* Score Circle */}
                    <div className="flex flex-col items-center flex-shrink-0">
                      <div className={`relative w-24 h-24 rounded-full flex items-center justify-center bg-gradient-to-br ${getScoreColor(idea.feasibilityScore)} shadow-lg mb-3`}>
                        <span className="text-3xl font-black text-white">{idea.feasibilityScore}</span>
                        <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 36 36">
                          <path
                            className="text-white/20"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                          />
                          <path
                            className="text-white"
                            strokeDasharray={`${idea.feasibilityScore}, 100`}
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Voting & Edit Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-gray-200 dark:border-gray-700/50">
                    {!isEditing ? (
                      <>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleVote(1)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all font-semibold ${idea.votes?.userVote === 1
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 ring-2 ring-green-500/20 shadow-sm'
                              : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                              }`}
                          >
                            <svg className="w-5 h-5" fill={idea.votes?.userVote === 1 ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                            </svg>
                            Upvote ({idea.votes?.up || 0})
                          </button>
                          <button
                            onClick={() => handleVote(-1)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all font-semibold ${idea.votes?.userVote === -1
                              ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 ring-2 ring-red-500/20 shadow-sm'
                              : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                              }`}
                          >
                            <svg className="w-5 h-5" fill={idea.votes?.userVote === -1 ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                            Downvote ({idea.votes?.down || 0})
                          </button>
                        </div>
                        <button
                          onClick={() => setIsEditing(true)}
                          className="px-5 py-2 rounded-xl text-indigo-600 dark:text-indigo-400 font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors flex items-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Edit & Re-Analyze
                        </button>
                      </>
                    ) : (
                      <div className="flex items-center gap-3 w-full justify-end">
                        <button
                          onClick={() => {
                            setIsEditing(false)
                            setEditTitle(idea.title)
                            setEditIdeaText(idea.ideaText)
                          }}
                          className="px-6 py-2.5 rounded-xl text-gray-600 dark:text-gray-300 font-semibold hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          disabled={isUpdating}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleUpdate}
                          disabled={isUpdating}
                          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold shadow-lg hover:shadow-xl hover:shadow-indigo-500/20 transition-all disabled:opacity-70 flex items-center gap-2"
                        >
                          {isUpdating ? (
                            <>
                              <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Analyzing...
                            </>
                          ) : (
                            <>
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                              Save & Re-Analyze
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Idea Description */}
              <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl rounded-[2rem] shadow-xl border border-gray-200/50 dark:border-gray-800/50 p-8 md:p-10">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-3">
                  <span className="w-2 h-8 rounded-full bg-indigo-500"></span>
                  Idea Description
                </h2>
                {isEditing ? (
                  <textarea
                    value={editIdeaText}
                    onChange={(e) => setEditIdeaText(e.target.value)}
                    className="w-full h-64 p-5 rounded-2xl border-2 border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 text-lg leading-relaxed text-gray-900 dark:text-gray-100 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none"
                    placeholder="Describe your startup idea..."
                  />
                ) : (
                  <p className="text-lg text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                    {idea.ideaText}
                  </p>
                )}
              </div>

              {/* Analysis Report */}
              {idea.analysisReport && !isEditing && (
                <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl rounded-[2rem] shadow-xl border border-gray-200/50 dark:border-gray-800/50 p-8 md:p-10">
                  <h2 className="text-3xl font-black bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-8">
                    Analysis Report
                  </h2>
                  <div className="space-y-6">
                    {idea.analysisReport.sections && idea.analysisReport.sections.length > 0 ? (
                      idea.analysisReport.sections.map((section, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="group p-6 rounded-2xl bg-gray-50/50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/50 hover:bg-white dark:hover:bg-gray-800 transition-colors duration-300"
                        >
                          <ReactMarkdown
                            components={{
                              h1: ({ children }) => <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-gray-100 flex items-center gap-3">
                                <span className="w-1.5 h-6 rounded-full bg-gradient-to-b from-indigo-500 to-pink-500"></span>
                                {children}
                              </h3>,
                              h2: ({ children }) => <h4 className="text-lg font-bold mb-2 text-gray-800 dark:text-gray-200 mt-4">{children}</h4>,
                              p: ({ children }) => <p className="text-gray-600 dark:text-gray-300 leading-relaxed mb-3 text-base">{children}</p>,
                              ul: ({ children }) => <ul className="space-y-2 mb-3">{children}</ul>,
                              li: ({ children }) => <li className="flex items-start gap-2 text-gray-600 dark:text-gray-300 text-base">
                                <span className="mt-2 w-1 h-1 rounded-full bg-indigo-500 flex-shrink-0"></span>
                                <span className="leading-relaxed">{children}</span>
                              </li>,
                              strong: ({ children }) => <strong className="font-bold text-gray-900 dark:text-gray-100">{children}</strong>
                            }}
                          >
                            {section.markdown.replace(/\{[\s\S]*"market_scope"[\s\S]*\}/i, '')}
                          </ReactMarkdown>
                        </motion.div>
                      ))
                    ) : idea.analysisReport.markdown ? (
                      <div className="p-6 rounded-2xl bg-gray-50/50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/50">
                        <ReactMarkdown
                          components={{
                            h1: ({ children }) => <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-gray-100 flex items-center gap-3">
                              <span className="w-1.5 h-6 rounded-full bg-gradient-to-b from-indigo-500 to-pink-500"></span>
                              {children}
                            </h3>,
                            h2: ({ children }) => <h4 className="text-lg font-bold mb-2 text-gray-800 dark:text-gray-200 mt-4">{children}</h4>,
                            p: ({ children }) => <p className="text-gray-600 dark:text-gray-300 leading-relaxed mb-3 text-base">{children}</p>,
                            ul: ({ children }) => <ul className="space-y-2 mb-3">{children}</ul>,
                            li: ({ children }) => <li className="flex items-start gap-2 text-gray-600 dark:text-gray-300 text-base">
                              <span className="mt-2 w-1 h-1 rounded-full bg-indigo-500 flex-shrink-0"></span>
                              <span className="leading-relaxed">{children}</span>
                            </li>,
                            strong: ({ children }) => <strong className="font-bold text-gray-900 dark:text-gray-100">{children}</strong>
                          }}
                        >
                          {idea.analysisReport.markdown.replace(/\{[\s\S]*"market_scope"[\s\S]*\}/i, '')}
                        </ReactMarkdown>
                      </div>
                    ) : null}
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              {!isEditing && (
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                  <Link
                    href="/chat"
                    className="flex-1 px-8 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white font-bold text-lg shadow-xl hover:shadow-2xl hover:shadow-indigo-500/20 transform hover:-translate-y-1 transition-all duration-300 text-center flex items-center justify-center gap-3"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Validate Another Idea
                  </Link>
                  <Link
                    href="/ideas"
                    className="flex-1 px-8 py-4 rounded-2xl bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-bold text-lg shadow-lg hover:shadow-xl border border-gray-200 dark:border-gray-700 transform hover:-translate-y-1 transition-all duration-300 text-center flex items-center justify-center gap-3"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                    </svg>
                    View All Ideas
                  </Link>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </DashboardLayout>
  )
}
