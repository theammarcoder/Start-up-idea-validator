"use client"
import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'

interface DataPoint {
    year: string
    value: number
}

interface CompetitorData {
    name: string
    data: DataPoint[]
    color: string
}

interface CompetitorComparisonChartProps {
    yourBusiness: {
        name: string
        data: DataPoint[]
    }
    competitors: {
        name: string
        data: DataPoint[]
    }[]
    title?: string
    description?: string
}

const COLORS = [
    '#10b981', // green - your business
    '#3b82f6', // blue - competitor 1
    '#f59e0b', // amber - competitor 2
    '#ef4444', // red - competitor 3
    '#8b5cf6', // purple - competitor 4
]

export default function CompetitorComparisonChart({
    yourBusiness,
    competitors,
    title = "Competitor Analysis",
    description = "Market performance comparison over time"
}: CompetitorComparisonChartProps) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
    const [hoveredSeries, setHoveredSeries] = useState<string | null>(null)

    // Combine all data series
    const allSeries: CompetitorData[] = [
        { ...yourBusiness, color: COLORS[0] },
        ...competitors.map((comp, idx) => ({ ...comp, color: COLORS[idx + 1] || COLORS[COLORS.length - 1] }))
    ]

    // Calculate year-over-year changes for each series
    const calculateYoYChange = (series: CompetitorData, yearIndex: number): number => {
        if (yearIndex === 0) return 0
        const currentValue = series.data[yearIndex].value
        const previousValue = series.data[yearIndex - 1].value
        if (previousValue === 0) return 0
        return ((currentValue - previousValue) / previousValue) * 100
    }

    // Find max value across all series
    const allValues = allSeries.flatMap(series => series.data.map(d => d.value))
    const maxValue = Math.max(...allValues)
    const yAxisMax = Math.ceil(maxValue * 1.1)
    const gridLines = [0, 0.25, 0.5, 0.75, 1]

    // Find max YoY change for bar scaling
    const allYoYChanges = allSeries.flatMap((series) =>
        series.data.map((_, idx) => Math.abs(calculateYoYChange(series, idx)))
    )
    const maxYoYChange = Math.max(...allYoYChanges, 20) // Minimum 20% for scaling

    // Assume all series have same years
    const years = yourBusiness.data.map(d => d.year)

    return (
        <div className="w-full p-6 sm:p-8 md:p-10 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 rounded-3xl shadow-2xl border border-slate-700/30 backdrop-blur-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 sm:mb-10 gap-4">
                <div>
                    <h3 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">{title}</h3>
                    <p className="text-sm sm:text-base text-slate-400 mt-2">{description}</p>
                </div>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-4 mb-8 pb-6 border-b border-slate-700/30">
                {allSeries.map((series, idx) => (
                    <div
                        key={idx}
                        className="flex items-center gap-2.5 cursor-pointer group"
                        onMouseEnter={() => setHoveredSeries(series.name)}
                        onMouseLeave={() => setHoveredSeries(null)}
                    >
                        <div
                            className="w-4 h-4 rounded-full shadow-lg transition-transform group-hover:scale-110"
                            style={{ backgroundColor: series.color, boxShadow: `0 0 12px ${series.color}40` }}
                        />
                        <span className={`text-sm font-medium ${hoveredSeries === series.name || hoveredSeries === null ? 'text-slate-200' : 'text-slate-500'} transition-colors`}>
                            {series.name}
                        </span>
                    </div>
                ))}
            </div>

            {/* Scrollable Container */}
            <div className="w-full overflow-x-auto pb-4">
                <div className="relative h-64 sm:h-80 min-w-[640px] w-full pt-6 sm:pt-8">
                    {/* Grid Lines */}
                    <div className="absolute inset-0 flex flex-col justify-between pointer-events-none top-8">
                        {gridLines.reverse().map((line, i) => (
                            <div key={i} className="w-full border-b border-slate-700/30 h-0 relative">
                                <span className="absolute -left-12 sm:-left-16 -top-2.5 text-xs sm:text-sm text-slate-400 font-mono w-10 sm:w-12 text-right">
                                    ${Math.round(yAxisMax * line)}B
                                </span>
                            </div>
                        ))}
                    </div>

                    {/* Growth/Decline Bar Columns */}
                    <div className="absolute inset-0 flex items-end justify-between px-2 sm:px-8 ml-12 sm:ml-0 top-8">
                        {years.map((year, yearIdx) => {
                            if (yearIdx === 0) return <div key={year} className="w-full" />

                            return (
                                <div key={year} className="flex flex-col items-center justify-end h-full w-full relative">
                                    {/* Stacked bars for each competitor */}
                                    <div className="flex items-end gap-0.5 mb-1 h-full justify-center">
                                        {allSeries.map((series, seriesIdx) => {
                                            const yoyChange = calculateYoYChange(series, yearIdx)
                                            const isGrowth = yoyChange >= 0
                                            const barHeight = (Math.abs(yoyChange) / maxYoYChange) * 30

                                            if (Math.abs(yoyChange) < 0.5) return null

                                            const isHighlighted = hoveredSeries === null || hoveredSeries === series.name

                                            return (
                                                <motion.div
                                                    key={seriesIdx}
                                                    initial={{ height: 0 }}
                                                    animate={{ height: `${barHeight}%` }}
                                                    transition={{ duration: 0.6, delay: seriesIdx * 0.05 }}
                                                    className={`w-3 sm:w-4 rounded-t-sm transition-opacity duration-300 ${isHighlighted ? 'opacity-60' : 'opacity-20'}`}
                                                    style={{
                                                        background: isGrowth
                                                            ? 'linear-gradient(to top, #10b981, #34d399)'
                                                            : 'linear-gradient(to top, #ef4444, #f87171)'
                                                    }}
                                                    title={`${series.name.split('(')[0].trim()}: ${yoyChange > 0 ? '+' : ''}${yoyChange.toFixed(1)}%`}
                                                />
                                            )
                                        })}
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {/* Lines for Each Series */}
                    <svg
                        className="absolute left-12 sm:left-0 right-2 sm:right-0 top-10 bottom-8 pointer-events-none"
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                    >
                        {allSeries.map((series, seriesIdx) => {
                            const linePoints = series.data.map((item, index) => {
                                const x = series.data.length > 1 ? (index / (series.data.length - 1)) * 100 : 50
                                const y = 100 - (item.value / yAxisMax) * 100
                                return { x, y }
                            })
                            const linePath = linePoints
                                .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
                                .join(' ')

                            const isHighlighted = hoveredSeries === null || hoveredSeries === series.name

                            return (
                                <g key={seriesIdx}>
                                    <path
                                        d={linePath}
                                        fill="none"
                                        stroke={series.color}
                                        strokeWidth={isHighlighted ? 2.5 : 1.5}
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        opacity={isHighlighted ? 1 : 0.3}
                                        className="transition-all duration-300"
                                    />
                                </g>
                            )
                        })}
                    </svg>

                    {/* Interactive Hover Areas */}
                    <div className="absolute inset-0 flex items-end justify-between px-2 sm:px-8 ml-12 sm:ml-0 top-8">
                        {years.map((year, index) => {
                            return (
                                <div
                                    key={year}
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
                                                className="absolute bottom-full mb-2 z-20 min-w-[180px]"
                                            >
                                                <div className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs rounded-lg py-3 px-4 shadow-xl text-left relative">
                                                    <div className="font-bold text-sm mb-2 border-b border-gray-700 dark:border-gray-300 pb-2">{year}</div>
                                                    {allSeries.map((series, idx) => {
                                                        const yoyChange = calculateYoYChange(series, index)
                                                        return (
                                                            <div key={idx} className="flex items-center justify-between gap-3 py-1">
                                                                <div className="flex items-center gap-2">
                                                                    <div
                                                                        className="w-2 h-2 rounded-full"
                                                                        style={{ backgroundColor: series.color }}
                                                                    />
                                                                    <span className="text-gray-300 dark:text-gray-600 text-xs truncate max-w-[70px]">
                                                                        {series.name.split('(')[0].trim()}
                                                                    </span>
                                                                </div>
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-semibold">${series.data[index].value}B</span>
                                                                    {index > 0 && (
                                                                        <span className={`text-[10px] font-medium ${yoyChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                                                            {yoyChange >= 0 ? '↑' : '↓'}{Math.abs(yoyChange).toFixed(1)}%
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )
                                                    })}
                                                    {/* Arrow */}
                                                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900 dark:border-t-white"></div>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {/* Invisible hover area */}
                                    <div className="h-full w-full cursor-pointer"></div>

                                    {/* Year Label */}
                                    <span className={`absolute -bottom-6 sm:-bottom-8 text-xs font-medium transition-colors duration-300 ${hoveredIndex === index ? 'text-emerald-300 font-semibold' : 'text-slate-400'}`}>
                                        {year}
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>

            <div className="mt-8 sm:mt-10 pt-6 border-t border-slate-700/30 text-center text-xs sm:text-sm text-slate-400 font-medium flex flex-wrap items-center justify-center gap-4">
                <span className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-gradient-to-r from-emerald-500 to-blue-500 shadow-lg" />
                    Revenue ($ Billions)
                </span>
                <span className="text-slate-600">|</span>
                <span className="flex items-center gap-2">
                    <span className="text-emerald-400 font-bold">↑</span> Growth
                </span>
                <span className="flex items-center gap-2">
                    <span className="text-red-400 font-bold">↓</span> Decline
                </span>
            </div>
        </div>
    )
}
