"use client"
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { apiFetch } from '../../../lib/api'
import Link from 'next/link'
import { useState } from 'react'
import { motion } from 'framer-motion'
import Logo from '../../../components/Logo'

const emailSchema = z.object({
  email: z.string().email('Please enter a valid email address')
})

const resetSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
})

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<'email' | 'reset' | 'success'>('email')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resetToken, setResetToken] = useState('')

  const emailForm = useForm<{email: string}>({ resolver: zodResolver(emailSchema) })
  const resetForm = useForm<{token: string; password: string}>({ resolver: zodResolver(resetSchema) })

  async function onEmailSubmit(values: { email: string }) {
    setIsSubmitting(true)
    setError(null)
    setMessage(null)
    try {
      const res = await apiFetch('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify(values) })
      const data = await res.json()
      
      if (!res.ok) {
        setError(data.message || 'An error occurred. Please try again.')
        setIsSubmitting(false)
        return
      }
      
      setEmail(values.email)
      setMessage(data.message || 'Password reset link sent to your email.')
      // In development, show token for testing
      if (data.token) {
        setResetToken(data.token)
        setStep('reset')
      } else {
        setStep('reset')
      }
      setIsSubmitting(false)
    } catch (err) {
      setError('An error occurred. Please try again.')
      setIsSubmitting(false)
    }
  }

  async function onResetSubmit(values: { token: string; password: string }) {
    setIsSubmitting(true)
    setError(null)
    try {
      const res = await apiFetch('/api/auth/reset-password', { method: 'POST', body: JSON.stringify(values) })
      const data = await res.json()
      
      if (!res.ok) {
        setError(data.message || 'Failed to reset password. Please try again.')
        setIsSubmitting(false)
        return
      }
      
      setStep('success')
      setIsSubmitting(false)
    } catch (err) {
      setError('An error occurred. Please try again.')
      setIsSubmitting(false)
    }
  }

  if (step === 'success') {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-gray-50 via-white to-indigo-50 dark:from-gray-950 dark:via-gray-900 dark:to-indigo-950">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 p-8 md:p-10 text-center"
        >
          <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center">
            <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">Password Reset Successful</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-8">Your password has been reset successfully. You can now sign in with your new password.</p>
          <Link
            href="/login"
            className="inline-block px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 text-white font-semibold hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-300"
          >
            Go to Sign In
          </Link>
        </motion.div>
      </main>
    )
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-gray-50 via-white to-indigo-50 dark:from-gray-950 dark:via-gray-900 dark:to-indigo-950">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 p-8 md:p-10">
          <div className="text-center mb-8">
            <div className="mb-4 flex justify-center">
              <Logo size="md" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              {step === 'email' ? 'Forgot Password?' : 'Reset Password'}
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              {step === 'email' 
                ? 'Enter your email address and we\'ll send you a reset link'
                : 'Enter the reset token and your new password'
              }
            </p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800"
            >
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </motion.div>
          )}

          {message && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800"
            >
              <p className="text-sm text-green-600 dark:text-green-400">{message}</p>
            </motion.div>
          )}

          {step === 'email' ? (
            <form onSubmit={emailForm.handleSubmit(onEmailSubmit)} className="space-y-6">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  {...emailForm.register('email')}
                  className={`w-full px-4 py-3 rounded-xl border ${
                    emailForm.formState.errors.email
                      ? 'border-red-300 dark:border-red-700 focus:ring-red-500 focus:border-red-500'
                      : 'border-gray-300 dark:border-gray-700 focus:ring-indigo-500 focus:border-indigo-500'
                  } bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 transition-colors`}
                  placeholder="you@example.com"
                />
                {emailForm.formState.errors.email && (
                  <p className="mt-2 text-sm text-red-600 dark:text-red-400">{emailForm.formState.errors.email.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 text-white font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Sending...
                  </>
                ) : (
                  'Send Reset Link'
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={resetForm.handleSubmit(onResetSubmit)} className="space-y-6">
              <div>
                <label htmlFor="token" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Reset Token
                </label>
                <input
                  id="token"
                  type="text"
                  {...resetForm.register('token')}
                  defaultValue={resetToken}
                  className={`w-full px-4 py-3 rounded-xl border ${
                    resetForm.formState.errors.token
                      ? 'border-red-300 dark:border-red-700 focus:ring-red-500 focus:border-red-500'
                      : 'border-gray-300 dark:border-gray-700 focus:ring-indigo-500 focus:border-indigo-500'
                  } bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 transition-colors`}
                  placeholder="Enter reset token from email"
                />
                {resetForm.formState.errors.token && (
                  <p className="mt-2 text-sm text-red-600 dark:text-red-400">{resetForm.formState.errors.token.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  New Password
                </label>
                <input
                  id="password"
                  type="password"
                  {...resetForm.register('password')}
                  className={`w-full px-4 py-3 rounded-xl border ${
                    resetForm.formState.errors.password
                      ? 'border-red-300 dark:border-red-700 focus:ring-red-500 focus:border-red-500'
                      : 'border-gray-300 dark:border-gray-700 focus:ring-indigo-500 focus:border-indigo-500'
                  } bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 transition-colors`}
                  placeholder="Enter your new password"
                />
                {resetForm.formState.errors.password && (
                  <p className="mt-2 text-sm text-red-600 dark:text-red-400">{resetForm.formState.errors.password.message}</p>
                )}
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  Must be at least 8 characters with uppercase, lowercase, and number
                </p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 text-white font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Resetting...
                  </>
                ) : (
                  'Reset Password'
                )}
              </button>
            </form>
          )}

          <div className="mt-8 text-center">
            <Link
              href="/login"
              className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
            >
              ← Back to Sign In
            </Link>
          </div>
        </div>
      </motion.div>
    </main>
  )
}
