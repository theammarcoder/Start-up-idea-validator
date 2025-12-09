"use client"
import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'

interface UserGrowthData {
    date: string
    value: number
}

interface UserGrowthChartProps {
    data: UserGrowthData[]
    title?: string
    description?: string
}

export default function UserGrowthChart({
    data,
    title = "User Growth",
    description = "Total users over the last 30 days."
}: UserGrowthChartProps) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

    if (!data || data.length === 0) return null

    const maxValue = Math.max(...data.map(d => d.value))
    // Ensure yAxisMax is at least 10
    const yAxisMax = Math.max(Math.ceil(maxValue * 1.1), 10)
    const gridLines = [0, 0.25, 0.5, 0.75, 1]

    // Line path points
    const linePoints = data.map((item, index) => {
        const x = data.length > 1 ? (index / (data.length - 1)) * 100 : 50
        const y = 100 - (item.value / yAxisMax) * 100
        return { x, y }
    })

    const linePath = linePoints
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
        .join(' ')

    // Area path (close the loop at the bottom)
    const areaPath = `${linePath} L 100 100 L 0 100 Z`

    // Calculate Growth
    const startValue = data[0].value
    const endValue = data[data.length - 1].value
    const growth = endValue - startValue
    const growthPct = startValue > 0 ? ((growth / startValue) * 100).toFixed(1) : (growth > 0 ? '100' : '0')

    return (
        <div className="w-full p-4 sm:p-6 md:p-8 bg-slate-950/90 dark:bg-slate-950/90 rounded-3xl shadow-2xl border border-slate-700/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4">
                <div>
                    <h3 className="text-lg sm:text-xl font-semibold text-slate-50">{title}</h3>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1">{description}</p>
                </div>
                <div className="flex items-center gap-3 px-4 py-2 bg-purple-500/10 border border-purple-400/40 rounded-xl">
                    <div className="flex flex-col">
                        <span className="text-[10px] font-semibold text-purple-300 uppercase tracking-[0.2em]">GROWTH</span>
                        <span className="text-base sm:text-lg font-bold text-purple-200">+{growth} Users</span>
                    </div>
                    <svg className="w-6 h-6 sm:w-7 sm:h-7 text-purple-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                </div>
            </div>

            {/* Scrollable Container for Mobile */}
            <div className="w-full overflow-x-auto pb-4">
                <div className="relative h-64 sm:h-80 min-w-[640px] w-full pt-6 sm:pt-8">
                    {/* Grid Lines */}
                    <div className="absolute inset-0 flex flex-col justify-between pointer-events-none top-8">
                        {gridLines.reverse().map((line, i) => (
                            <div key={i} className="w-full border-b border-gray-100 dark:border-gray-700/50 h-0 relative">
                                <span className="absolute -left-10 sm:-left-14 -top-2 text-[10px] sm:text-xs text-slate-500 w-8 sm:w-10 text-right">
                                    {Math.round(yAxisMax * line)}
                                </span>
                            </div>
                        ))}
                    </div>

                    {/* Enhanced Candlestick Chart */}
                    <svg
                        className="absolute left-10 sm:left-0 right-2 sm:right-0 top-10 bottom-8 pointer-events-none"
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                    >
                        {/* Gradient Definition */}
                        <defs>
                            <linearGradient id="growthGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#a855f7" stopOpacity="0.3" />
                                <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
                            </linearGradient>
                            <linearGradient id="candleUp" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#a855f7" stopOpacity="1" />
                                <stop offset="100%" stopColor="#9333ea" stopOpacity="0.8" />
                            </linearGradient>
                            <linearGradient id="candleDown" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#ec4899" stopOpacity="1" />
                                <stop offset="100%" stopColor="#db2777" stopOpacity="0.8" />
                            </linearGradient>
                        </defs>

                        {/* Subtle Area Fill */}
                        <path
                            d={areaPath}
                            fill="url(#growthGradient)"
                            stroke="none"
                        />

                        {/* Candlesticks */}
                        {linePoints.map((p, idx) => {
                            const wickWidth = 0.35
                            const candleWidth = 1.2
                            
                            // Determine if up or down based on adjacent values
                            let isUp = true
                            if (idx > 0 && data[idx].value < data[idx - 1].value) {
                                isUp = false
                            }
                            
                            // Calculate high and low (add variance for visual effect)
                            const variance = yAxisMax * 0.025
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
                                        stroke={isUp ? "#a855f7" : "#ec4899"}
                                        strokeWidth={wickWidth}
                                        strokeOpacity="0.6"
                                    />
                                    
                                    {/* Candle body */}
                                    <rect
                                        x={p.x - candleWidth / 2}
                                        y={Math.min(baseY, baseY)}
                                        width={candleWidth}
                                        height={variance / yAxisMax * 100}
                                        fill={isUp ? "url(#candleUp)" : "url(#candleDown)"}
                                        stroke={isUp ? "#a855f7" : "#ec4899"}
                                        strokeWidth={0.3}
                                        rx={0.15}
                                    />
                                </g>
                            )
                        })}

                        {/* Trend line with enhanced visibility */}
                        <path
                            d={linePath}
                            fill="none"
                            stroke="#a855f7"
                            strokeWidth={1.2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            opacity="0.4"
                            strokeDasharray="3,2"
                        />
                    </svg>

                    {/* Interactive Overlay */}
                    <div className="absolute inset-0 flex items-end justify-between px-2 sm:px-8 ml-10 sm:ml-0 top-8">
                        {data.map((item, index) => {
                            return (
                                <div
                                    key={item.date}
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
                                                    <div className="font-bold text-sm mb-1">{item.value} Users</div>
                                                    <div className="text-gray-300 dark:text-gray-600 mb-1">{item.date}</div>
                                                    {/* Arrow */}
                                                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900 dark:border-t-white"></div>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {/* Invisible Hover Bar */}
                                    <div className="h-full w-full cursor-pointer hover:bg-white/5 transition-colors rounded-t-sm"></div>

                                    {/* Date Label (show every 5th label) */}
                                    {(index % 5 === 0 || index === data.length - 1) && (
                                        <span className={`absolute -bottom-6 sm:-bottom-8 text-[9px] sm:text-[10px] font-medium transition-colors duration-300 ${hoveredIndex === index ? 'text-purple-300 font-semibold' : 'text-slate-500'
                                            }`}>
                                            {item.date.slice(5)}
                                        </span>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>
        </div>
    )
}
