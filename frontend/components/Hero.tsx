"use client"
import Link from 'next/link'
import { motion } from 'framer-motion'
import ImageCarousel from './ImageCarousel'
import Logo from './Logo'

export default function Hero() {
  return (
    <section className="relative">
      {/* Hero slider - first thing users see */}
      <ImageCarousel />

      {/* Hero content below slider */}
      <div className="bg-gradient-to-b from-black to-black dark:from-black dark:to-black">
        <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-center max-w-3xl mx-auto"
          >
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600 bg-clip-text text-transparent mb-6">
              Validate Your Startup Ideas With AI
            </h1>
            <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
              Submit your idea and get a comprehensive analysis instantly: SWOT analysis, market validation,
              competitor insights, feasibility assessment, and actionable next steps—all powered by advanced AI.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                href="/register"
                className="group relative px-8 py-4 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 text-white font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300 overflow-hidden"
              >
                <span className="relative z-10 flex items-center gap-2">
                  Get Started Free
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-blue-700 via-blue-500 to-blue-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </Link>
              <Link
                href="/login"
                className="px-8 py-4 rounded-xl border-2 border-gray-700 text-gray-300 font-semibold hover:border-blue-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all duration-300"
              >
                Sign In
              </Link>
            </div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="mt-6 text-sm text-gray-500 dark:text-gray-400"
            >
              No credit card required • Instant results • Free forever
            </motion.p>
          </motion.div>
        </div>
      </div>
    </section>
  )
}