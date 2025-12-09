"use client"
import Link from 'next/link'

interface LogoProps {
  className?: string
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
}

export default function Logo({ className = '', size = 'md', showText = true }: LogoProps) {
  const sizes = {
    sm: { icon: 'w-6 h-6', container: 'w-8 h-8', text: 'text-lg' },
    md: { icon: 'w-8 h-8', container: 'w-10 h-10', text: 'text-xl' },
    lg: { icon: 'w-12 h-12', container: 'w-16 h-16', text: 'text-2xl' }
  }

  const { icon: iconSize, container: containerSize, text: textSize } = sizes[size]

  return (
    <Link href="/" className={`inline-flex items-center gap-2 ${className}`}>
      <div className={`${containerSize} rounded-xl bg-gradient-to-br from-blue-600 via-blue-500 to-blue-700 flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300`}>
        <svg className={`${iconSize} text-white`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      </div>
      {showText && (
        <span className={`font-bold ${textSize} bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600 bg-clip-text text-transparent`}>
          Startup Validator
        </span>
      )}
    </Link>
  )
}
