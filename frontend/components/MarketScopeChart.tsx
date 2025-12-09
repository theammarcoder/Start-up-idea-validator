"use client"
import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'

interface MarketData {
    year: string
    value: number
}

interface MarketScopeChartProps {
    data: MarketData[]
    title?: string
    description?: string
    unit?: string
    footerLabel?: string
}

export default function MarketScopeChart({
    data,
    title = "Market Scope (Pro)",
    description = "Projected revenue growth based on AI market assumptions.",
    unit = "$",
    footerLabel = "Revenue in billions (AI-estimated market scope)"
}: MarketScopeChartProps) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

    if (!data || data.length === 0) return null

    const maxValue = Math.max(...data.map(d => d.value))
    const yAxisMax = Math.ceil((maxValue * 1.1) / 10)  // Scale down by 10x for better visibility
    const gridLines = [0, 0.25, 0.5, 0.75, 1]

    // Line path points for overlay graph
    const linePoints = data.map((item, index) => {
        const x = data.length > 1 ? (index / (data.length - 1)) * 100 : 50
        const y = 100 - (item.value / yAxisMax) * 100
        return { x, y }
    })
    const linePath = linePoints
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
        .join(' ')

    // Calculate CAGR
    const startValue = data[0].value
    const endValue = data[data.length - 1].value
    const years = data.length - 1
    const cagr = years > 0 ? (((endValue / startValue) ** (1 / years)) - 1) * 100 : 0

    return (
        <div className="w-full p-4 sm:p-6 md:p-8 bg-slate-950/90 dark:bg-slate-950/90 rounded-3xl shadow-2xl border border-slate-700/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4">
                <div>
                    <h3 className="text-lg sm:text-xl font-semibold text-slate-50">{title}</h3>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1">{description}</p>
                </div>
                <div className="flex items-center gap-3 px-4 py-2 bg-emerald-500/10 border border-emerald-400/40 rounded-xl">
                    <div className="flex flex-col">
                        <span className="text-[10px] font-semibold text-emerald-300 uppercase tracking-[0.2em]">CAGR</span>
                        <span className="text-base sm:text-lg font-bold text-emerald-200">+{cagr.toFixed(1)}%</span>
                    </div>
                    <svg className="w-6 h-6 sm:w-7 sm:h-7 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                </div>
            </div>

            {/* Scrollable Container for Mobile */}
            <div className="w-full overflow-x-auto">
                <div className="relative h-64 sm:h-80 min-w-[640px] w-full pt-6 sm:pt-8">
                    {/* Grid Lines */}
                    <div className="absolute inset-0 flex flex-col justify-between pointer-events-none top-8">
                        {gridLines.reverse().map((line, i) => (
                            <div key={i} className="w-full border-b border-gray-100 dark:border-gray-700/50 h-0 relative">
                                <span className="absolute -left-10 sm:-left-14 -top-2 text-[10px] sm:text-xs text-slate-500 w-8 sm:w-10 text-right">
                                    {unit === '$' ? '$' : ''}{Math.round(yAxisMax * line)}{unit !== '$' ? unit : 'B'}
                                </span>
                            </div>
                        ))}
                    </div>

                    {/* Candlestick Chart Overlay */}
                    <svg
                        className="absolute left-10 sm:left-0 right-2 sm:right-0 top-10 bottom-8 pointer-events-none"
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                    >
                        {/* Defs for gradients */}
                        <defs>
                            <linearGradient id="candleGradientUp" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#e9ff74" stopOpacity="1" />
                                <stop offset="100%" stopColor="#d4ff74" stopOpacity="0.8" />
                            </linearGradient>
                            <linearGradient id="candleGradientDown" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#ff6b6b" stopOpacity="1" />
                                <stop offset="100%" stopColor="#ff5555" stopOpacity="0.8" />
                            </linearGradient>
                        </defs>

                        {/* Candlesticks - without markers */}
                        {linePoints.map((p, idx) => {
                            const wickWidth = 0.4
                            const candleWidth = 1.5
                            
                            // Determine if up or down based on adjacent values
                            let isUp = true
                            if (idx > 0 && data[idx].value < data[idx - 1].value) {
                                isUp = false
                            }
                            
                            // Calculate high and low (add variance for visual effect)
                            const variance = yAxisMax * 0.03
                            const baseY = p.y
                            const highY = baseY - (variance / yAxisMax * 100)
                            const lowY = baseY + (variance / yAxisMax * 100)
                            
                            return (
                                <g key={idx}>
                                    {/* Wick - vertical line from high to low */}
                                    <line
                                        x1={p.x}
                                        y1={highY}
                                        x2={p.x}
                                        y2={lowY}
                                        stroke={isUp ? "#e9ff74" : "#ff6b6b"}
                                        strokeWidth={wickWidth}
                                        strokeOpacity="0.7"
                                    />
                                    
                                    {/* Candle body */}
                                    <rect
                                        x={p.x - candleWidth / 2}
                                        y={Math.min(baseY, baseY)}
                                        width={candleWidth}
                                        height={variance / yAxisMax * 100}
                                        fill={isUp ? "url(#candleGradientUp)" : "url(#candleGradientDown)"}
                                        stroke={isUp ? "#e9ff74" : "#ff6b6b"}
                                        strokeWidth={0.3}
                                        rx={0.2}
                                    />
                                </g>
                            )
                        })}
                    </svg>

                    {/* Bars Container */}
                    <div className="absolute inset-0 flex items-end justify-between px-2 sm:px-8 ml-10 sm:ml-0 top-8">
                        {data.map((item, index) => {
                            const heightPercentage = (item.value / yAxisMax) * 100
                            const prevValue = index > 0 ? data[index - 1].value : item.value
                            const yoyGrowth = index > 0 ? ((item.value - prevValue) / prevValue) * 100 : 0

                            return (
                                <div
                                    key={item.year}
                                    className="flex flex-col items-center justify-end h-full w-full group relative"
                                    onMouseEnter={() => setHoveredIndex(index)}
                                    onMouseLeave={() => setHoveredIndex(null)}
                                >
                                    {/* Tooltip */}
                                    <AnimatePresence>
                                        {hoveredIndex === index && (
                                            <motion.div
                                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                                className="absolute bottom-full mb-2 z-20 min-w-[120px]"
                                            >
                                                <div className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs rounded-lg py-2 px-3 shadow-xl text-center relative">
                                                    <div className="font-bold text-sm mb-1">
                                                        {unit === '$' ? '$' : ''}{(item.value / 10).toFixed(1)}{unit !== '$' ? unit : 'B'}
                                                    </div>
                                                    <div className="text-gray-300 dark:text-gray-600 mb-1">{item.year}</div>
                                                    {index > 0 && (
                                                        <div className={`font-medium ${yoyGrowth >= 0 ? 'text-green-400 dark:text-green-600' : 'text-red-400 dark:text-red-600'}`}>
                                                            {yoyGrowth >= 0 ? '+' : ''}{yoyGrowth.toFixed(1)}% YoY
                                                        </div>
                                                    )}
                                                    {/* Arrow */}
                                                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900 dark:border-t-white"></div>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {/* Bar Wrapper */}
                                    <div className="h-full w-full flex items-end justify-center px-1 sm:px-2 cursor-pointer">
                                        {/* The Bar */}
                                        <motion.div
                                            initial={{ height: 0 }}
                                            animate={{ height: `${heightPercentage}%` }}
                                            transition={{ duration: 0.8, delay: index * 0.1, ease: "easeOut" }}
                                            className={`w-full max-w-[18px] sm:max-w-[34px] rounded-t-md transition-all duration-300 shadow-sm ${hoveredIndex === index
                                                ? 'bg-gradient-to-t from-indigo-400 via-indigo-300 to-sky-300 shadow-indigo-400/40 shadow-lg scale-105'
                                                : 'bg-gradient-to-t from-slate-600 via-indigo-500 to-sky-500 opacity-90'
                                                }`}
                                        >
                                        </motion.div>
                                    </div>

                                    {/* Year Label */}
                                    <span className={`absolute -bottom-6 sm:-bottom-8 text-[10px] sm:text-xs font-medium transition-colors duration-300 ${hoveredIndex === index ? 'text-indigo-200 font-semibold' : 'text-slate-500'
                                        }`}>
                                        {item.year}
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>

        </div>
    )
}
