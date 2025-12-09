"use client"
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import toast from 'react-hot-toast'
import { apiFetch } from '../../lib/api'
import { useAuthStore } from '../../hooks/useAuthStore'
import DashboardLayout from '../../components/DashboardLayout'
import MarketScopeChart from '../../components/MarketScopeChart'
import CompetitorComparisonChart from '../../components/CompetitorComparisonChart'

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title must be less than 200 characters'),
  ideaText: z.string().min(10, 'Idea description must be at least 10 characters').max(5000, 'Idea description must be less than 5000 characters'),
  model: z.enum(['flash', 'pro']).default('flash')
})

type FormData = z.infer<typeof schema>

interface StreamingSection {
  type: string
  content: string
  markdown: string
}

interface MarketData {
  year: string
  value: number
}

interface ProsConsSummary {
  pros: number
  cons: number
  neutral: number
}

export default function ChatPage() {
  const router = useRouter()
  const { user, accessToken } = useAuthStore()
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<StreamingSection[]>([])
  const [prosCons, setProsCons] = useState<ProsConsSummary | null>(null)
  const [currentSection, setCurrentSection] = useState<{ type: string; markdown: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [feasibilityScore, setFeasibilityScore] = useState<number | null>(null)
  const [marketData, setMarketData] = useState<MarketData[]>([])
  const [competitorData, setCompetitorData] = useState<any>(null)
  const [chatActivity, setChatActivity] = useState<any[]>([])
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isHydrated, setIsHydrated] = useState(false)
  const [streamMarkdown, setStreamMarkdown] = useState<string>('')
  const [isCancelled, setIsCancelled] = useState(false)
  const [sessionId, setSessionId] = useState<string>('')
  const [analysisModel, setAnalysisModel] = useState<'flash' | 'pro'>('flash')
  const [isPro, setIsPro] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  const { register, handleSubmit, formState: { errors }, reset, watch, getValues } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { model: 'flash' }
  })

  useEffect(() => {
    setIsHydrated(true)
  }, [])

  useEffect(() => {
    if (!isHydrated) return
    if (accessToken) {
      setIsAuthenticated(true)
    } else {
      // Clear chat state on logout
      setAnalysisResult([])
      setStreamMarkdown('')
      setFeasibilityScore(null)
      setMarketData([])
      setAnalysisModel('flash')
      setSessionId('')
      reset()
      localStorage.removeItem('chatState')
      setIsAuthenticated(false)
      router.push('/login')
    }
  }, [accessToken, router, isHydrated, reset])

  // Clear chat state when user changes
  useEffect(() => {
    if (!isHydrated) return

    // When user changes, clear chat state if it belongs to different user
    const savedState = localStorage.getItem('chatState')
    if (savedState && user?._id) {
      try {
        const parsed = JSON.parse(savedState)
        if (parsed.userId && parsed.userId !== user._id) {
          // Different user, clear everything
          localStorage.removeItem('chatState')
          setAnalysisResult([])
          setStreamMarkdown('')
          setFeasibilityScore(null)
          setMarketData([])
          setCompetitorData(null)
          setProsCons(null)
          reset({ model: 'flash' })
        }
      } catch (err) {
        localStorage.removeItem('chatState')
      }
    }
  }, [user?._id, isHydrated, reset])

  // Fetch subscription status
  useEffect(() => {
    if (!isHydrated || !accessToken) return

    const fetchSubscriptionStatus = async () => {
      try {
        const res = await apiFetch('/api/payment/subscription-status')
        if (res.ok) {
          const data = await res.json()
          setIsPro(data.isPro)
        }
      } catch (err) {
        console.error('Failed to fetch subscription status:', err)
      }
    }

    fetchSubscriptionStatus()

    // Set up interval to check subscription status periodically (every 5 seconds for 30 seconds)
    // This ensures user gets Pro access shortly after payment is processed
    let checkCount = 0
    const interval = setInterval(() => {
      fetchSubscriptionStatus()
      checkCount++
      if (checkCount >= 6) {
        clearInterval(interval)
      }
    }, 5000)

    return () => clearInterval(interval)
  }, [isHydrated, accessToken])

  // Fetch chat activity
  useEffect(() => {
    if (!isHydrated || !accessToken) return

    const fetchChatActivity = async () => {
      try {
        const res = await apiFetch('/api/chat/stats/activity')
        if (res.ok) {
          const data = await res.json()
          setChatActivity(data.data || [])
        }
      } catch (err) {
        console.error('Failed to fetch chat activity:', err)
      }
    }

    fetchChatActivity()
  }, [isHydrated, accessToken])

  // Load saved state from localStorage on mount
  useEffect(() => {
    if (!isHydrated || !user?._id) return

    try {
      const savedState = localStorage.getItem('chatState')
      if (savedState) {
        const parsed = JSON.parse(savedState)

        // Validate that saved state belongs to current user
        if (parsed.userId !== user._id) {
          console.log('Chat state belongs to different user, clearing...')
          localStorage.removeItem('chatState')
          return
        }

        if (parsed.analysisResult) setAnalysisResult(parsed.analysisResult)
        if (parsed.streamMarkdown) setStreamMarkdown(parsed.streamMarkdown)
        if (parsed.feasibilityScore !== null) setFeasibilityScore(parsed.feasibilityScore)
        if (parsed.marketData) setMarketData(parsed.marketData)
        if (parsed.analysisModel) setAnalysisModel(parsed.analysisModel)
        if (parsed.formData) {
          reset(parsed.formData)
        }
      }
    } catch (err) {
      console.error('Failed to load saved chat state:', err)
      localStorage.removeItem('chatState') // Clear corrupted state
    }
  }, [isHydrated, user, reset])

  // Save state to localStorage whenever it changes
  useEffect(() => {
    if (!isHydrated || !user?._id) return

    // Only save if we have some data
    if (streamMarkdown || analysisResult.length > 0 || getValues('title') || getValues('ideaText')) {
      const stateToSave = {
        userId: user._id,  // Include user ID for validation
        analysisResult,
        streamMarkdown,
        feasibilityScore,
        marketData,
        analysisModel,
        formData: {
          title: getValues('title'),
          ideaText: getValues('ideaText'),
          model: getValues('model')
        }
      }
      localStorage.setItem('chatState', JSON.stringify(stateToSave))
    }
  }, [analysisResult, streamMarkdown, feasibilityScore, marketData, analysisModel, getValues, isHydrated, user])

  useEffect(() => {
    if (endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [currentSection, analysisResult, streamMarkdown])

  const extractFeasibilityScore = (text: string): number | null => {
    // Try multiple patterns
    const patterns = [
      /Feasibility Score[:\s]*(\d+)/i,
      /Score[:\s]*(\d+)\/100/i,
      /(\d+)\/100/
    ]

    for (const pattern of patterns) {
      const match = text.match(pattern)
      if (match) {
        const score = parseInt(match[1], 10)
        if (!isNaN(score) && score >= 0 && score <= 100) return score
      }
    }
    return null
  }

  const parseSectionsFromMarkdown = (markdown: string): StreamingSection[] => {
    const sections: StreamingSection[] = []
    // Remove embedded market_scope JSON block (used only for charts)
    const cleaned = markdown.replace(/\{[\s\S]*"market_scope"[\s\S]*\}/i, '')
    const lines = cleaned.split('\n')
    let current: { type: string; content: string[] } | null = null

    for (const line of lines) {
      if (line.startsWith('#')) {
        if (current) {
          sections.push({
            type: current.type,
            content: current.content.join('\n'),
            markdown: `# ${current.type}\n` + current.content.join('\n')
          })
        }
        const heading = line.replace(/^#+/, '').trim()
        current = { type: heading, content: [] }
      } else if (current) {
        current.content.push(line)
      }
    }

    if (current) {
      sections.push({
        type: current.type,
        content: current.content.join('\n'),
        markdown: `# ${current.type}\n` + current.content.join('\n')
      })
    }

    return sections
  }

  const onSubmit = async (data: FormData) => {
    // Validate Pro model access
    if (data.model === 'pro' && !isPro) {
      toast.error('Pro model requires a subscription');
      router.push('/pricing');
      return;
    }

    try {
      setIsAnalyzing(true)
      setError(null)
      setAnalysisResult([])
      setCurrentSection(null)
      setStreamMarkdown('')
      setFeasibilityScore(null)
      setMarketData([])
      setCompetitorData(null)
      setProsCons(null)
      setIsCancelled(false)
      setAnalysisModel(data.model)

      // Create abort controller for cancellation
      abortControllerRef.current = new AbortController()

      const response = await apiFetch('/api/ideas/validate', {
        method: 'POST',
        body: JSON.stringify({
          title: data.title,
          ideaText: data.ideaText,
          model: data.model
        }),
        signal: abortControllerRef.current.signal
      })

      if (!response.ok) {
        // Try to surface a meaningful error message from the API if available
        let message = 'Failed to start analysis'
        try {
          const errorData = await response.json()
          if (errorData?.message) message = errorData.message
        } catch {
          // ignore JSON parse errors and fall back to default message
        }
        throw new Error(message)
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) {
        throw new Error('No response body')
      }

      let buffer = ''
      let sections: StreamingSection[] = []
      let fullMarkdown = ''
      let currentEvent = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done || isCancelled) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          // Handle SSE format: event: name \n data: {...}
          if (line.startsWith('event: ')) {
            currentEvent = line.slice(7).trim()
          } else if (line.startsWith('data: ')) {
            const dataStr = line.slice(6)
            if (dataStr === '[DONE]') continue

            try {
              const parsed: any = JSON.parse(dataStr)

              // Determine event name from SSE "event" field, custom payload, or fallback to currentEvent/default
              const eventName = (parsed.event || parsed.type || currentEvent || (parsed.markdown ? 'section' : 'message')) as string

              if ((eventName === 'section' || eventName === 'message') && parsed.markdown) {
                // Accumulate the markdown stream
                fullMarkdown += parsed.markdown

                // Check for hidden competitor JSON block
                const jsonStartIndex = fullMarkdown.indexOf('---COMPETITOR_JSON_START---')

                if (jsonStartIndex !== -1) {
                  // Only show content BEFORE the JSON block
                  setStreamMarkdown(fullMarkdown.substring(0, jsonStartIndex))

                  // Try to extract the complete JSON block if end tag exists
                  const jsonEndIndex = fullMarkdown.indexOf('---COMPETITOR_JSON_END---')
                  if (jsonEndIndex !== -1) {
                    try {
                      const jsonStr = fullMarkdown.substring(
                        jsonStartIndex + '---COMPETITOR_JSON_START---'.length,
                        jsonEndIndex
                      ).trim()
                      const competitorJson = JSON.parse(jsonStr)
                      if (competitorJson.competitor_analysis) {
                        setCompetitorData(competitorJson.competitor_analysis)
                      }
                    } catch (e) {
                      console.log('Failed to parse hidden competitor JSON')
                    }
                  }
                } else {
                  // No JSON block start found yet, show everything
                  setStreamMarkdown(fullMarkdown)
                }

                // Try to extract feasibility score from the aggregated markdown
                const score = extractFeasibilityScore(fullMarkdown)
                if (score !== null) {
                  setFeasibilityScore(score)
                }
              } else if (eventName === 'market_data' && parsed.marketData && Array.isArray(parsed.marketData)) {
                // Optional structured market data from the API for the Pro model
                setMarketData(parsed.marketData as MarketData[])
              } else if (eventName === 'done') {
                // Analysis complete
                console.log('Analysis stream completed')
              } else if (eventName === 'error') {
                console.error('Analysis error:', parsed.message)
                setError(parsed.message || 'Analysis failed')
              }
            } catch (e) {
              console.error('Failed to parse SSE data:', e, 'Data:', dataStr)
            }
          }
        }
      }

      if (fullMarkdown.trim().length > 0) {
        // Clean markdown for final parsing (remove JSON block)
        const jsonStartIndex = fullMarkdown.indexOf('---COMPETITOR_JSON_START---')
        const cleanMarkdown = jsonStartIndex !== -1 ? fullMarkdown.substring(0, jsonStartIndex) : fullMarkdown

        const sections = parseSectionsFromMarkdown(cleanMarkdown)
        setAnalysisResult(sections)

        // Build simple pros/cons summary for graph visualization
        let pros = 0
        let cons = 0
        let neutral = 0
        sections.forEach((s) => {
          const heading = s.type.toLowerCase()
          const lines = s.markdown.split('\n').filter((l) => l.trim().startsWith('-') || l.trim().startsWith('*'))
          const count = lines.length || 1
          if (heading.includes('pro') || heading.includes('advantage')) {
            pros += count
          } else if (heading.includes('con') || heading.includes('risk') || heading.includes('challenge')) {
            cons += count
          } else {
            neutral += count
          }
        })
        if (pros + cons + neutral > 0) {
          setProsCons({ pros, cons, neutral })
        }
      }

      if (!isCancelled) {
        toast.success('Analysis complete!')
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Analysis error:', err)
        setError(err.message || 'Failed to analyze idea')
        toast.error('Analysis failed. Please try again.')
      }
    } finally {
      setIsAnalyzing(false)
      abortControllerRef.current = null
    }
  }

  const handleStop = () => {
    setIsCancelled(true)
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    setIsAnalyzing(false)
    toast.success('Analysis stopped')
  }

  const copyToClipboard = async (text: string, successMessage: string = 'Copied to clipboard') => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(successMessage)
    } catch (err) {
      console.error('Copy failed:', err)
      toast.error('Failed to copy')
    }
  }

  const handleCopyFullAnalysis = () => {
    const text = analysisResult.length > 0
      ? analysisResult.map((s) => s.markdown).join('\n\n')
      : streamMarkdown

    if (!text) {
      toast.error('Nothing to copy yet')
      return
    }
    copyToClipboard(text, 'Full analysis copied')
  }

  const handleSaveIdea = async () => {
    try {
      if (!feasibilityScore) {
        toast.error('Cannot save idea without a feasibility score')
        return
      }

      const formData = getValues()
      const response = await apiFetch('/api/ideas', {
        method: 'POST',
        body: JSON.stringify({
          title: formData.title,
          ideaText: formData.ideaText,
          feasibilityScore,
          analysisReport: {
            sections: analysisResult,
            markdown: streamMarkdown
          },
          model: analysisModel
        })
      })

      if (!response.ok) {
        throw new Error('Failed to save idea')
      }

      const data = await response.json()
      toast.success('Idea saved successfully!')
      router.push(`/ideas/${data.idea._id}`)
    } catch (err: any) {
      console.error('Save error:', err)
      toast.error(err.message || 'Failed to save idea')
    }
  }

  if (!accessToken) return null

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="space-y-10 py-10"
        >
          {/* Enhanced Header */}
          <div className="text-center mb-12">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.5 }}
            >
              <h1 className="text-5xl md:text-7xl font-black bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 bg-clip-text text-transparent mb-6 tracking-tight">
                Validate Your Vision
              </h1>
              <p className="text-xl md:text-2xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto font-light leading-relaxed">
                Transform your startup idea into a market-ready plan with our advanced AI analysis engine.
              </p>
            </motion.div>
          </div>

          {/* Enhanced Form Card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="relative group"
          >
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 rounded-[2.5rem] opacity-20 group-hover:opacity-30 blur-xl transition duration-500"></div>
            <form onSubmit={handleSubmit(onSubmit)} className="relative bg-gray-900/95 dark:bg-gray-900/95 backdrop-blur-2xl rounded-[2rem] shadow-2xl border border-gray-800 dark:border-gray-700/30 p-8 md:p-10 space-y-8">

              {/* Title Input */}
              <div className="space-y-3">
                <label htmlFor="title" className="block text-sm font-bold text-white dark:text-gray-200 uppercase tracking-wider">
                  Idea Title
                </label>
                <input
                  id="title"
                  {...register('title')}
                  disabled={isAnalyzing}
                  className="w-full px-6 py-5 rounded-2xl border-2 border-gray-700 dark:border-gray-700 bg-gray-800/50 dark:bg-gray-800/50 text-white dark:text-gray-100 text-lg placeholder-gray-500 focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="e.g., AI-powered meal planning app for busy professionals"
                />
                {errors.title && (
                  <p className="text-sm text-red-500 font-medium flex items-center gap-1 mt-2">
                    {errors.title.message}
                  </p>
                )}
              </div>

              {/* Description Textarea */}
              <div className="space-y-3">
                <label htmlFor="ideaText" className="block text-sm font-bold text-white dark:text-gray-200 uppercase tracking-wider">
                  Idea Description
                </label>
                <textarea
                  id="ideaText"
                  {...register('ideaText')}
                  disabled={isAnalyzing}
                  rows={8}
                  className="w-full px-6 py-5 rounded-2xl border-2 border-gray-700 dark:border-gray-700 bg-gray-800/50 dark:bg-gray-800/50 text-white dark:text-gray-100 text-lg placeholder-gray-500 focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 resize-none disabled:opacity-50 disabled:cursor-not-allowed leading-relaxed"
                  placeholder="Describe your startup idea in detail. Include target market, problem it solves, potential solutions, unique value proposition..."
                />
                {errors.ideaText && (
                  <p className="text-sm text-red-500 font-medium flex items-center gap-1 mt-2">
                    {errors.ideaText.message}
                  </p>
                )}
              </div>

              {/* Model Selection */}
              <div className="space-y-3">
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider mb-4">
                  Analysis Model
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Flash Model */}
                  <label className={`relative flex items-start p-6 rounded-2xl border-2 transition-all duration-300 cursor-pointer group/card ${watch('model') === 'flash'
                    ? 'border-indigo-500 bg-slate-900/70 dark:bg-slate-900/80 shadow-lg scale-[1.02]'
                    : 'border-gray-700 dark:border-gray-700 bg-slate-900/40 dark:bg-slate-900/40 hover:border-indigo-400 dark:hover:border-indigo-500'
                    }`}>
                    <input type="radio" {...register('model')} value="flash" disabled={isAnalyzing} className="sr-only" />
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${watch('model') === 'flash' ? 'border-indigo-400' : 'border-slate-500'}`}>
                          {watch('model') === 'flash' && <div className="w-3 h-3 rounded-full bg-indigo-400" />}
                        </div>
                        <span className="font-bold text-lg text-slate-100">Flash</span>
                        <span className="ml-auto px-3 py-1 text-xs font-bold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full uppercase tracking-wide">Fast</span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">Quick, essential analysis perfect for initial validation.</p>
                    </div>
                  </label>

                  {/* Pro Model */}
                  <div
                    className={`relative flex items-start p-6 rounded-2xl border-2 transition-all duration-300 group/card ${isPro
                      ? `cursor-pointer ${watch('model') === 'pro'
                        ? 'border-purple-500 bg-slate-900/70 dark:bg-slate-900/80 shadow-lg scale-[1.02]'
                        : 'border-gray-700 dark:border-gray-700 bg-slate-900/40 dark:bg-slate-900/40 hover:border-purple-400 dark:hover:border-purple-500'
                      }`
                      : 'border-orange-500/30 bg-slate-900/40 cursor-not-allowed opacity-60'
                      }`}
                  >
                    {!isPro && (
                      <div className="absolute top-2 right-2 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded">
                        PRO
                      </div>
                    )}
                    <label className={`flex-1 ${isPro ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
                      {isPro && <input type="radio" {...register('model')} value="pro" disabled={isAnalyzing} className="sr-only" />}
                      <div>
                        <div className="flex items-center gap-3 mb-3">
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${isPro && watch('model') === 'pro' ? 'border-purple-400' : 'border-slate-500'}`}>
                            {isPro && watch('model') === 'pro' && <div className="w-3 h-3 rounded-full bg-purple-400" />}
                          </div>
                          <span className="font-bold text-lg text-slate-100">Pro</span>
                          <span className="ml-auto px-3 py-1 text-xs font-bold bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 rounded-full uppercase tracking-wide">Deep Dive</span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">Comprehensive market research and detailed strategic insights.</p>
                        {!isPro && (
                          <button
                            type="button"
                            onClick={() => router.push('/pricing')}
                            className="mt-4 text-sm font-semibold text-purple-400 hover:text-purple-300 underline"
                          >
                            Upgrade to Pro →
                          </button>
                        )}
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 flex flex-col sm:flex-row gap-4">
                <motion.button
                  type="submit"
                  disabled={isAnalyzing}
                  whileHover={{ scale: isAnalyzing ? 1 : 1.02 }}
                  whileTap={{ scale: isAnalyzing ? 1 : 0.98 }}
                  className="flex-1 py-5 px-8 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white font-bold text-xl shadow-xl hover:shadow-2xl hover:shadow-indigo-500/20 transform transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                >
                  {isAnalyzing ? (
                    <>
                      <svg className="animate-spin h-6 w-6" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Analyzing Market...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <span>Generate Analysis</span>
                    </>
                  )}
                </motion.button>

                {isAnalyzing && (
                  <motion.button
                    type="button"
                    onClick={handleStop}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="py-5 px-8 rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400 font-bold text-lg border-2 border-red-500/20 hover:bg-red-500/20 transition-all duration-300"
                  >
                    Stop
                  </motion.button>
                )}
              </div>
            </form>
          </motion.div>

          {/* Error Display */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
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
          </AnimatePresence>

          {/* Analysis Results */}
          <AnimatePresence>
            {(analysisResult.length > 0 || streamMarkdown.length > 0 || isAnalyzing) && (
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 40 }}
                className="relative"
              >
                <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-[2.5rem] opacity-10 blur-xl"></div>
                <div className="relative bg-white/90 dark:bg-gray-900/90 backdrop-blur-2xl rounded-[2rem] shadow-2xl border border-white/20 dark:border-gray-700/30 p-8 md:p-12">

                  <div className="flex flex-col md:flex-row items-center justify-between mb-10 gap-6">
                    <div className="flex items-center gap-3">
                      <h2 className="text-3xl md:text-4xl font-black bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                        Analysis Report
                      </h2>
                      <button
                        type="button"
                        onClick={handleCopyFullAnalysis}
                        className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-full border border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                        title="Copy full analysis"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16h8M8 12h8M8 8h4m-6 8a2 2 0 01-2-2V6a2 2 0 012-2h5l3 3h4a2 2 0 012 2v7a2 2 0 01-2 2H7z" />
                        </svg>
                      </button>
                    </div>

                    {/* Save Button - Always visible if not analyzing, disabled if no score */}
                    {!isAnalyzing && (
                      <motion.button
                        onClick={handleSaveIdea}
                        disabled={feasibilityScore === null}
                        whileHover={{ scale: feasibilityScore !== null ? 1.05 : 1 }}
                        whileTap={{ scale: feasibilityScore !== null ? 0.95 : 1 }}
                        className={`px-8 py-4 rounded-2xl font-semibold text-lg shadow-xl flex items-center gap-3 transition-all duration-300 ${feasibilityScore !== null
                          ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 text-white hover:shadow-emerald-400/30'
                          : 'bg-gray-900/60 dark:bg-gray-900/70 text-gray-500 border border-gray-700/70 cursor-not-allowed'
                          }`}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                        </svg>
                        {feasibilityScore !== null ? 'Save Analysis' : 'Analysis Incomplete'}
                      </motion.button>
                    )}
                  </div>

                  {/* Feasibility Score Card */}
                  {feasibilityScore !== null && (
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="mb-10 p-8 rounded-3xl bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-indigo-950/30 dark:via-purple-950/30 dark:to-pink-950/30 border border-indigo-100 dark:border-indigo-800/50"
                    >
                      <div className="flex flex-col items-center text-center">
                        <span className="text-sm font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-2">Feasibility Score</span>
                        <div className="text-7xl font-black bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-4">
                          {feasibilityScore}
                        </div>
                        <div className="h-2 w-48 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mb-4">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${feasibilityScore}%` }}
                            transition={{ duration: 1, delay: 0.5 }}
                            className="h-full bg-gradient-to-r from-indigo-500 to-pink-500"
                          />
                        </div>
                        <p className="text-lg font-medium text-gray-700 dark:text-gray-300">
                          {feasibilityScore >= 80 ? '🚀 Exceptional Potential' :
                            feasibilityScore >= 60 ? '✨ Strong Potential' :
                              feasibilityScore >= 40 ? '⚠️ Moderate Risk' :
                                '🛑 High Risk'}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* Market Scope Chart */}
                  {marketData.length > 0 && analysisModel === 'pro' && (
                    <div className="mb-10">
                      <MarketScopeChart
                        data={marketData}
                        title="Business Growth Projection"
                        description="AI-projected business performance based on market analysis."
                      />
                    </div>
                  )}

                  {/* Competitor Comparison Chart */}
                  {competitorData && competitorData.your_business && competitorData.competitors && analysisModel === 'pro' && (
                    <div className="mb-10">
                      <CompetitorComparisonChart
                        yourBusiness={competitorData.your_business}
                        competitors={competitorData.competitors}
                        title="Competitor Analysis"
                        description="Market performance comparison: Your startup vs key competitors"
                      />
                    </div>
                  )}

                  {/* Pros & Cons Graph */}
                  {prosCons && (
                    <div className="mb-10">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
                        <span className="inline-block w-1.5 h-6 rounded-full bg-gradient-to-b from-emerald-400 to-rose-400"></span>
                        Pros &amp; Cons Overview
                      </h3>
                      <div className="w-full rounded-2xl bg-gray-100 dark:bg-gray-800 p-4 md:p-6 shadow-inner">
                        {(() => {
                          const total = prosCons.pros + prosCons.cons + prosCons.neutral
                          const safeTotal = total || 1
                          const prosPct = (prosCons.pros / safeTotal) * 100
                          const consPct = (prosCons.cons / safeTotal) * 100
                          const neutralPct = (prosCons.neutral / safeTotal) * 100
                          return (
                            <div className="space-y-4">
                              <div className="h-4 w-full rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden flex">
                                <div
                                  className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500"
                                  style={{ width: `${prosPct}%` }}
                                />
                                <div
                                  className="h-full bg-gradient-to-r from-rose-400 to-rose-500"
                                  style={{ width: `${consPct}%` }}
                                />
                                <div
                                  className="h-full bg-gradient-to-r from-sky-400 to-sky-500"
                                  style={{ width: `${neutralPct}%` }}
                                />
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                                <div className="flex items-center gap-2">
                                  <span className="inline-block w-3 h-3 rounded-full bg-emerald-400" />
                                  <span className="text-gray-700 dark:text-gray-300 font-medium">Pros</span>
                                  <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">
                                    {prosCons.pros} points
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="inline-block w-3 h-3 rounded-full bg-rose-400" />
                                  <span className="text-gray-700 dark:text-gray-300 font-medium">Cons</span>
                                  <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">
                                    {prosCons.cons} points
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="inline-block w-3 h-3 rounded-full bg-sky-400" />
                                  <span className="text-gray-700 dark:text-gray-300 font-medium">Neutral</span>
                                  <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">
                                    {prosCons.neutral} points
                                  </span>
                                </div>
                              </div>
                            </div>
                          )
                        })()}
                      </div>
                    </div>
                  )}

                  {/* Content Sections */}
                  <div className="space-y-8">
                    <AnimatePresence>
                      {analysisResult.map((section, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="group relative p-8 rounded-3xl bg-gray-50/50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/50 hover:bg-white dark:hover:bg-gray-800 transition-colors duration-300"
                        >
                          <ReactMarkdown
                            components={{
                              h1: ({ children }) => <h3 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100 flex items-center gap-3">
                                <span className="w-2 h-8 rounded-full bg-gradient-to-b from-indigo-500 to-pink-500"></span>
                                {children}
                              </h3>,
                              h2: ({ children }) => <h4 className="text-xl font-bold mb-3 text-gray-800 dark:text-gray-200 mt-6">{children}</h4>,
                              p: ({ children }) => (
                                <p className="relative text-gray-600 dark:text-gray-300 leading-relaxed mb-4 text-lg pr-10">
                                  {children}
                                  <button
                                    type="button"
                                    onClick={() => copyToClipboard(String(children))}
                                    className="absolute top-1 right-0 inline-flex items-center justify-center w-7 h-7 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100/70 dark:hover:bg-gray-700/70 text-xs"
                                    title="Copy paragraph"
                                  >
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16h8M8 12h8M8 8h4m-6 8a2 2 0 01-2-2V6a2 2 0 012-2h5l3 3h4a2 2 0 012 2v7a2 2 0 01-2 2H7z" />
                                    </svg>
                                  </button>
                                </p>
                              ),
                              ul: ({ children }) => <ul className="space-y-3 mb-4">{children}</ul>,
                              li: ({ children }) => <li className="flex items-start gap-3 text-gray-600 dark:text-gray-300">
                                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 flex-shrink-0"></span>
                                <span className="leading-relaxed">{children}</span>
                              </li>,
                              strong: ({ children }) => <strong className="font-bold text-gray-900 dark:text-gray-100">{children}</strong>
                            }}
                          >
                            {section.markdown}
                          </ReactMarkdown>
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    {/* Streaming Content */}
                    {analysisResult.length === 0 && streamMarkdown.length > 0 && (
                      <div className="p-8 rounded-3xl bg-gray-50/50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/50 animate-pulse">
                        <ReactMarkdown
                          components={{
                            h1: ({ children }) => <h3 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100 flex items-center gap-3">
                              <span className="w-2 h-8 rounded-full bg-gradient-to-b from-indigo-500 to-pink-500"></span>
                              {children}
                            </h3>,
                            h2: ({ children }) => <h4 className="text-xl font-bold mb-3 text-gray-800 dark:text-gray-200 mt-6">{children}</h4>,
                            p: ({ children }) => (
                              <p className="relative text-gray-600 dark:text-gray-300 leading-relaxed mb-4 text-lg pr-10">
                                {children}
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(String(children))}
                                  className="absolute top-1 right-0 inline-flex items-center justify-center w-7 h-7 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100/70 dark:hover:bg-gray-700/70 text-xs"
                                  title="Copy paragraph"
                                >
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16h8M8 12h8M8 8h4m-6 8a2 2 0 01-2-2V6a2 2 0 012-2h5l3 3h4a2 2 0 012 2v7a2 2 0 01-2 2H7z" />
                                  </svg>
                                </button>
                              </p>
                            ),
                            ul: ({ children }) => <ul className="space-y-3 mb-4">{children}</ul>,
                            li: ({ children }) => <li className="flex items-start gap-3 text-gray-600 dark:text-gray-300">
                              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 flex-shrink-0"></span>
                              <span className="leading-relaxed">{children}</span>
                            </li>,
                            strong: ({ children }) => <strong className="font-bold text-gray-900 dark:text-gray-100">{children}</strong>
                          }}
                        >
                          {streamMarkdown.replace(/\{[\s\S]*"market_scope"[\s\S]*\}/, '')}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>

                  {/* Loading Indicator */}
                  {isAnalyzing && (
                    <div className="mt-8 flex items-center justify-center gap-3 text-indigo-600 dark:text-indigo-400 font-medium animate-pulse">
                      <div className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce" style={{ animationDelay: '0s' }}></div>
                      <div className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      <div className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                      <span>Generating insights...</span>
                    </div>
                  )}

                  <div ref={endRef} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </DashboardLayout>
  )
}
