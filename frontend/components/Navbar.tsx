"use client"
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useAuthStore, clearAuth } from '../hooks/useAuthStore'
import { usePathname } from 'next/navigation'
import toast from 'react-hot-toast'
import Logo from './Logo'
import PricingModal from './PricingModal'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [showPricing, setShowPricing] = useState(false)
  const { user, accessToken } = useAuthStore()
  const pathname = usePathname()

  const hideNavbar = pathname?.startsWith('/chat') || pathname?.startsWith('/ideas')

  useEffect(() => {
    if (hideNavbar) return
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [hideNavbar])

  if (hideNavbar) {
    return null
  }

  const handleLogout = () => {
    clearAuth()
    toast.success('Logged out successfully')
  }

  return (
    <header className={`sticky top-0 z-50 backdrop-blur-md transition-all duration-300 ${scrolled
      ? 'bg-black/90 dark:bg-black/90 shadow-md border-b border-gray-800 dark:border-gray-800'
      : 'bg-black/60 dark:bg-black/60 border-b border-transparent'
      }`}>
      <nav className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Logo size="sm" />

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-8">
          <Link
            href="/"
            className="text-sm font-medium text-white dark:text-white hover:text-blue-400 dark:hover:text-blue-400 transition-colors"
          >
            Home
          </Link>
          {accessToken && user ? (
            <>
              <Link
                href="/chat"
                className="text-sm font-medium text-white dark:text-white hover:text-blue-400 dark:hover:text-blue-400 transition-colors px-4 py-2 rounded-lg hover:bg-gray-800 dark:hover:bg-gray-800"
              >
                Dashboard
              </Link>
              <Link
                href="/ideas"
                className="text-sm font-medium text-white dark:text-white hover:text-blue-400 dark:hover:text-blue-400 transition-colors px-4 py-2 rounded-lg hover:bg-gray-800 dark:hover:bg-gray-800"
              >
                My Ideas
              </Link>
              <button
                onClick={handleLogout}
                className="px-6 py-2.5 rounded-xl bg-gray-800 dark:bg-gray-800 text-white dark:text-white font-semibold text-sm hover:bg-gray-700 dark:hover:bg-gray-700 transition-all duration-300"
              >
                Logout
              </button>
              {!user.isPro && (
                <button
                  onClick={() => setShowPricing(true)}
                  className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-lg font-medium text-sm transition-all shadow-lg shadow-indigo-500/20"
                >
                  Upgrade to Pro
                </button>
              )}
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-white dark:text-white hover:text-blue-400 dark:hover:text-blue-400 transition-colors px-4 py-2 rounded-lg hover:bg-gray-800 dark:hover:bg-gray-800"
              >
                Sign In
              </Link>
              <Link
                href="/pricing"
                className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-lg font-medium text-sm transition-all shadow-lg shadow-indigo-500/20"
              >
                Upgrade
              </Link>
              <Link
                href="/register"
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 text-white font-semibold text-sm shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-300"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          aria-label="Toggle menu"
          onClick={() => setOpen(!open)}
          className="md:hidden p-2 rounded-lg text-white dark:text-white hover:bg-gray-800 dark:hover:bg-gray-800 transition-colors"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            {open ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </nav>

      {/* Mobile menu */}
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="md:hidden border-t border-gray-800 dark:border-gray-800 bg-black/95 dark:bg-black/95 backdrop-blur-md"
        >
          <div className="mx-auto max-w-7xl px-4 py-4 flex flex-col gap-3">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="text-sm font-medium text-white dark:text-white hover:text-blue-400 dark:hover:text-blue-400 transition-colors py-2"
            >
              Home
            </Link>
            {accessToken && user ? (
              <>
                <Link
                  href="/chat"
                  onClick={() => setOpen(false)}
                  className="text-sm font-medium text-white dark:text-white hover:text-blue-400 dark:hover:text-blue-400 transition-colors py-2"
                >
                  Dashboard
                </Link>
                <Link
                  href="/ideas"
                  onClick={() => setOpen(false)}
                  className="text-sm font-medium text-white dark:text-white hover:text-blue-400 dark:hover:text-blue-400 transition-colors py-2"
                >
                  My Ideas
                </Link>
                {!user.isPro && (
                  <button
                    onClick={() => {
                      setOpen(false);
                      setShowPricing(true);
                    }}
                    className="w-full px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold text-sm text-center hover:from-indigo-500 hover:to-purple-500 transition-all duration-300 mt-2"
                  >
                    Upgrade to Pro
                  </button>
                )}
                <button
                  onClick={() => {
                    handleLogout()
                    setOpen(false)
                  }}
                  className="w-full px-6 py-3 rounded-xl bg-gray-800 dark:bg-gray-800 text-white dark:text-white font-semibold text-sm text-center hover:bg-gray-700 dark:hover:bg-gray-700 transition-all duration-300 mt-2"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="text-sm font-medium text-white dark:text-white hover:text-blue-400 dark:hover:text-blue-400 transition-colors py-2"
                >
                  Sign In
                </Link>
                <Link
                  href="/pricing"
                  onClick={() => setOpen(false)}
                  className="w-full px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold text-sm text-center hover:from-indigo-500 hover:to-purple-500 transition-all duration-300 mt-2 block"
                >
                  Upgrade
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 text-white font-semibold text-sm text-center shadow-md hover:shadow-lg transition-all duration-300 mt-2 block"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </motion.div>
      )}

      <PricingModal isOpen={showPricing} onClose={() => setShowPricing(false)} />
    </header>
  )
}