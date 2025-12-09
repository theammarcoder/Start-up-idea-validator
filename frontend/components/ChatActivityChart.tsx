"use client"
import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'

interface ChatActivityData {
    date: string
    value: number
}

interface ChatActivityChartProps {
    data: ChatActivityData[]
    title?: string
    description?: string
}

export default function ChatActivityChart({
    data,
    title = "Chat Activity",
    description = "Daily message volume over the last 30 days."
}: ChatActivityChartProps) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

    if (!data || data.length === 0) return null

    const maxValue = Math.max(...data.map(d => d.value))
    // Ensure yAxisMax is at least 10 to avoid flat graphs for low data
    const yAxisMax = Math.max(Math.ceil(maxValue * 1.1), 10)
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

    // Calculate Total Messages in period
    const totalMessages = data.reduce((acc, curr) => acc + curr.value, 0)
    const avgMessages = Math.round(totalMessages / data.length)

    return (
        <div className="w-full p-4 sm:p-6 md:p-8 bg-slate-950/90 dark:bg-slate-950/90 rounded-3xl shadow-2xl border border-slate-700/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4">
                <div>
                    <h3 className="text-lg sm:text-xl font-semibold text-slate-50">{title}</h3>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1">{description}</p>
                </div>
                <div className="flex items-center gap-3 px-4 py-2 bg-teal-500/10 border border-teal-400/40 rounded-xl">
                    <div className="flex flex-col">
                        <span className="text-[10px] font-semibold text-teal-300 uppercase tracking-[0.2em]">AVG / DAY</span>
                        <span className="text-base sm:text-lg font-bold text-teal-200">{avgMessages}</span>
                    </div>
                    <svg className="w-6 h-6 sm:w-7 sm:h-7 text-teal-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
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

                    {/* Line + Dots Overlay */}
                    <svg
                        className="absolute left-10 sm:left-0 right-2 sm:right-0 top-10 bottom-8 pointer-events-none"
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                    >
                        <path
                            d={linePath}
                            fill="none"
                            stroke="#4fd1c5" // teal-400
                            strokeWidth={1.2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        {linePoints.map((p, idx) => (
                            <circle
                                key={idx}
                                cx={p.x}
                                cy={p.y}
                                r={1.6}
                                fill="#4fd1c5"
                            />
                        ))}
                    </svg>

                    {/* Bars Container */}
                    <div className="absolute inset-0 flex items-end justify-between px-2 sm:px-8 ml-10 sm:ml-0 top-8">
                        {data.map((item, index) => {
                            const heightPercentage = (item.value / yAxisMax) * 100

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
                                                    <div className="font-bold text-sm mb-1">{item.value} Msgs</div>
                                                    <div className="text-gray-300 dark:text-gray-600 mb-1">{item.date}</div>
                                                    {/* Arrow */}
                                                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900 dark:border-t-white"></div>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {/* Bar Wrapper */}
                                    <div className="h-full w-full flex items-end justify-center px-0.5 sm:px-1 cursor-pointer">
                                        {/* The Bar */}
                                        <motion.div
                                            initial={{ height: 0 }}
                                            animate={{ height: `${heightPercentage}%` }}
                                            transition={{ duration: 0.8, delay: index * 0.05, ease: "easeOut" }}
                                            className={`w-full max-w-[8px] sm:max-w-[14px] rounded-t-sm transition-all duration-300 shadow-sm ${hoveredIndex === index
                                                ? 'bg-gradient-to-t from-teal-400 via-teal-300 to-emerald-300 shadow-teal-400/40 shadow-lg scale-110'
                                                : 'bg-gradient-to-t from-slate-600 via-teal-500 to-emerald-500 opacity-90'
                                                }`}
                                        >
                                        </motion.div>
                                    </div>

                                    {/* Date Label (show every 5th label to avoid clutter) */}
                                    {(index % 5 === 0 || index === data.length - 1) && (
                                        <span className={`absolute -bottom-6 sm:-bottom-8 text-[9px] sm:text-[10px] font-medium transition-colors duration-300 ${hoveredIndex === index ? 'text-teal-200 font-semibold' : 'text-slate-500'
                                            }`}>
                                            {item.date.slice(5)} {/* Show MM-DD */}
                                        </span>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>

            <div className="mt-6 sm:mt-8 text-center text-[11px] sm:text-xs text-slate-500 font-medium flex items-center justify-center gap-2">
                <span className="w-2 h-2 rounded-full bg-gradient-to-r from-slate-500 via-teal-500 to-emerald-400" />
                Daily message volume
            </div>
        </div>
    )
}
