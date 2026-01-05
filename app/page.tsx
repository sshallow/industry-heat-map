"use client"

import { useState, useMemo, useEffect } from "react"
import { HeatmapCanvas } from "@/components/heatmap-canvas"
import { IndustrySidebar } from "@/components/industry-sidebar"
import { SliderZoom } from "@/components/slider-zoom"
import { chartData } from "@/lib/data"
import { Maximize2, Minimize2, LayoutGrid, BarChart3, Menu, X } from "lucide-react"

type TimeScale = "daily" | "weekly"

export default function Home() {
  const [timeScale, setTimeScale] = useState<TimeScale>("daily")
  const [customOrder, setCustomOrder] = useState<number[] | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showSidebar, setShowSidebar] = useState(true)
  const [xZoomRange, setXZoomRange] = useState<[number, number]>([0, 100])
  const [yZoomRange, setYZoomRange] = useState<[number, number]>([0, 100])
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  const currentData = chartData[timeScale]

  const processedData = useMemo(() => {
    const data2D: number[][] = Array(currentData.industries.length)
      .fill(0)
      .map(() => Array(currentData.dates.length).fill(0))

    currentData.heatmapData.forEach(([dateIdx, industryIdx, value]) => {
      data2D[industryIdx][dateIdx] = value
    })

    if (!customOrder) {
      return {
        ...currentData,
        data2D,
      }
    }

    const newIndustries = customOrder.map((i) => currentData.industries[i])
    const reorderedData = customOrder.map((oldIndex) => data2D[oldIndex])

    return {
      ...currentData,
      industries: newIndustries,
      data2D: reorderedData,
    }
  }, [currentData, customOrder])

  const stats = useMemo(() => {
    const values = currentData.heatmapData.map((item) => item[2])
    return {
      max: Math.max(...values),
      min: Math.min(...values),
      avg: values.reduce((a, b) => a + b, 0) / values.length,
      count: values.length,
    }
  }, [currentData])

  const handleCellClick = (industry: string, date: string, value: number) => {
    navigator.clipboard.writeText(industry).then(() => {
      const notification = document.createElement("div")
      notification.textContent = `已复制: ${industry}`
      notification.className =
        "fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-blue-600 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-fade-in-out font-medium"
      document.body.appendChild(notification)
      setTimeout(() => notification.remove(), 2000)
    })
  }

  useEffect(() => {
    if (customOrder) {
      localStorage.setItem(`customOrder_${timeScale}`, JSON.stringify(customOrder))
    }
  }, [customOrder, timeScale])

  useEffect(() => {
    const saved = localStorage.getItem(`customOrder_${timeScale}`)
    if (saved) {
      try {
        setCustomOrder(JSON.parse(saved))
      } catch (e) {
        console.error("Failed to load saved order:", e)
      }
    } else {
      setCustomOrder(null)
    }
  }, [timeScale])

  useEffect(() => {
    setXZoomRange([0, 100])
    setYZoomRange([0, 100])
  }, [timeScale])

  const visibleXRange: [number, number] = useMemo(() => {
    const totalDates = currentData.dates.length
    const start = Math.floor((xZoomRange[0] / 100) * totalDates)
    const end = Math.ceil((xZoomRange[1] / 100) * totalDates)
    return [start, Math.max(start + 1, end)]
  }, [xZoomRange, currentData.dates.length])

  const visibleYRange: [number, number] = useMemo(() => {
    const totalIndustries = processedData.industries.length
    const start = Math.floor((yZoomRange[0] / 100) * totalIndustries)
    const end = Math.ceil((yZoomRange[1] / 100) * totalIndustries)
    return [start, Math.max(start + 1, end)]
  }, [yZoomRange, processedData.industries.length])

  return (
    <div className={`flex flex-col h-screen bg-zinc-950 text-white ${isFullscreen ? "fixed inset-0 z-50" : ""}`}>
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm">
        <div className="container mx-auto px-3 md:px-6 py-3 md:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h1 className="text-lg md:text-2xl font-semibold text-white flex items-center gap-2 md:gap-3">
                <button
                  onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
                  className="md:hidden p-1 rounded hover:bg-zinc-800"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <BarChart3 className="w-5 h-5 md:w-7 md:h-7 text-blue-500 flex-shrink-0" />
                <span className="truncate">行业热度指数</span>
              </h1>
              <p className="text-xs md:text-sm text-zinc-400 mt-1 hidden md:block">
                基于成交额 Z-Score 的多时间尺度热力图
              </p>
            </div>

            <div className="flex items-center gap-2 md:gap-3">
              <div className="flex gap-1 md:gap-2 bg-zinc-800/50 p-1 rounded-lg border border-zinc-700">
                <button
                  onClick={() => setTimeScale("daily")}
                  className={`px-2 md:px-4 py-1 md:py-2 rounded-md text-xs md:text-sm font-medium transition-all ${
                    timeScale === "daily"
                      ? "bg-blue-600 text-white shadow-lg"
                      : "text-zinc-400 hover:text-white hover:bg-zinc-700/50"
                  }`}
                >
                  日线
                </button>
                <button
                  onClick={() => setTimeScale("weekly")}
                  className={`px-2 md:px-4 py-1 md:py-2 rounded-md text-xs md:text-sm font-medium transition-all ${
                    timeScale === "weekly"
                      ? "bg-blue-600 text-white shadow-lg"
                      : "text-zinc-400 hover:text-white hover:bg-zinc-700/50"
                  }`}
                >
                  周线
                </button>
              </div>

              <button
                onClick={() => setShowSidebar(!showSidebar)}
                className="hidden md:block p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
                title={showSidebar ? "隐藏侧边栏" : "显示侧边栏"}
              >
                <LayoutGrid className="w-5 h-5" />
              </button>

              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="p-1 md:p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
                title={isFullscreen ? "退出全屏" : "全屏"}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4 md:w-5 md:h-5" />
                ) : (
                  <Maximize2 className="w-4 h-4 md:w-5 md:h-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Info panel */}
      <div className="border-b border-zinc-800 bg-blue-950/20">
        <div className="container mx-auto px-3 md:px-6 py-2 md:py-3">
          <div className="flex flex-wrap items-center gap-2 md:gap-4 text-xs md:text-sm">
            <div className="flex items-center gap-2">
              <span className="text-zinc-400 hidden md:inline">当前视图:</span>
              <span className="text-white font-medium">{currentData.timeScale}</span>
            </div>
            <div className="w-px h-4 bg-zinc-700 hidden md:block" />
            <div className="flex items-center gap-2">
              <span className="text-zinc-400 hidden md:inline">数据范围:</span>
              <span className="text-white font-mono text-[10px] md:text-xs">
                {currentData.dates[visibleXRange[0]]} → {currentData.dates[visibleXRange[1] - 1]}
              </span>
            </div>
            <div className="w-px h-4 bg-zinc-700 hidden md:block" />
            <div className="flex items-center gap-2">
              <span className="text-zinc-400 hidden md:inline">行业:</span>
              <span className="text-white font-medium">
                {visibleYRange[1] - visibleYRange[0]} / {processedData.industries.length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="border-b border-zinc-800 bg-zinc-900/30">
        <div className="container mx-auto px-3 md:px-6 py-2 md:py-4">
          <div className="grid grid-cols-4 gap-2 md:gap-4">
            <div className="bg-zinc-800/30 rounded-lg p-2 md:p-3 border border-zinc-700/50">
              <div className="text-lg md:text-2xl font-bold text-blue-400">{stats.max.toFixed(2)}</div>
              <div className="text-[10px] md:text-xs text-zinc-400 mt-1">最高</div>
            </div>
            <div className="bg-zinc-800/30 rounded-lg p-2 md:p-3 border border-zinc-700/50">
              <div className="text-lg md:text-2xl font-bold text-orange-400">{stats.min.toFixed(2)}</div>
              <div className="text-[10px] md:text-xs text-zinc-400 mt-1">最低</div>
            </div>
            <div className="bg-zinc-800/30 rounded-lg p-2 md:p-3 border border-zinc-700/50">
              <div className="text-lg md:text-2xl font-bold text-green-400">{stats.avg.toFixed(2)}</div>
              <div className="text-[10px] md:text-xs text-zinc-400 mt-1">平均</div>
            </div>
            <div className="bg-zinc-800/30 rounded-lg p-2 md:p-3 border border-zinc-700/50">
              <div className="text-lg md:text-2xl font-bold text-purple-400">{stats.count.toLocaleString()}</div>
              <div className="text-[10px] md:text-xs text-zinc-400 mt-1 hidden md:block">数据点</div>
              <div className="text-[10px] md:text-xs text-zinc-400 mt-1 md:hidden">点数</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden relative">
        {showSidebar && (
          <div className="hidden md:block w-64 flex-shrink-0">
            <IndustrySidebar
              industries={currentData.industries}
              onReorder={setCustomOrder}
              onReset={() => setCustomOrder(null)}
            />
          </div>
        )}

        {mobileSidebarOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex">
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <div className="relative w-72 max-w-[80vw] bg-zinc-900 border-r border-zinc-800 shadow-2xl">
              <div className="flex items-center justify-between p-4 border-b border-zinc-800">
                <h3 className="font-semibold text-white">行业排序</h3>
                <button onClick={() => setMobileSidebarOpen(false)} className="p-1 rounded hover:bg-zinc-800">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <IndustrySidebar
                industries={currentData.industries}
                onReorder={(order) => {
                  setCustomOrder(order)
                  setMobileSidebarOpen(false)
                }}
                onReset={() => {
                  setCustomOrder(null)
                  setMobileSidebarOpen(false)
                }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 flex overflow-hidden">
            {/* Y-axis labels */}
            <div className="flex flex-col justify-around py-2 md:py-4 pr-1 md:pr-3 bg-zinc-900/50 border-r border-zinc-800 overflow-auto">
              {processedData.industries.slice(visibleYRange[0], visibleYRange[1]).map((industry, i) => (
                <div
                  key={i}
                  className="text-[10px] md:text-xs text-zinc-400 text-right whitespace-nowrap h-10 flex items-center"
                >
                  {industry}
                </div>
              ))}
            </div>

            {/* Canvas和Y轴滑块 */}
            <div className="flex-1 flex overflow-hidden">
              <div className="flex-1 p-2 md:p-4 overflow-hidden">
                <div
                  className="w-full h-full"
                  style={{
                    minHeight: `${(visibleYRange[1] - visibleYRange[0]) * 40}px`,
                  }}
                >
                  <HeatmapCanvas
                    data={processedData.data2D}
                    dates={processedData.dates}
                    industries={processedData.industries}
                    onCellClick={handleCellClick}
                    xZoomRange={xZoomRange}
                    yZoomRange={yZoomRange}
                    onXZoomChange={setXZoomRange}
                    onYZoomChange={setYZoomRange}
                  />
                </div>
              </div>

              <div className="w-12 p-2 bg-zinc-900/50 border-l border-zinc-800">
                <SliderZoom
                  start={yZoomRange[0]}
                  end={yZoomRange[1]}
                  onChange={(start, end) => setYZoomRange([start, end])}
                  orientation="vertical"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-800 bg-zinc-900/50 p-3">
            <div className="container mx-auto">
              <SliderZoom
                start={xZoomRange[0]}
                end={xZoomRange[1]}
                onChange={(start, end) => setXZoomRange([start, end])}
                orientation="horizontal"
              />
              <div className="flex items-center justify-between text-xs text-zinc-500 mt-2">
                <span>
                  X: {visibleXRange[1] - visibleXRange[0]} / {processedData.dates.length} | Y:{" "}
                  {visibleYRange[1] - visibleYRange[0]} / {processedData.industries.length}
                </span>
                <button
                  onClick={() => {
                    setXZoomRange([0, 100])
                    setYZoomRange([0, 100])
                  }}
                  className="text-blue-400 hover:text-blue-300 transition-colors"
                >
                  重置缩放
                </button>
              </div>
            </div>
          </div>

          {/* Color legend */}
          <div className="border-t border-zinc-800 bg-zinc-900/50 p-3 md:p-4">
            <div className="container mx-auto">
              <div className="flex flex-col md:flex-row items-center justify-center gap-2 md:gap-4">
                <span className="text-xs text-zinc-400">颜色映射:</span>
                <div className="flex flex-col md:flex-row items-center gap-2 w-full md:w-auto">
                  <div
                    className="w-full md:w-64 h-6 rounded"
                    style={{
                      background:
                        "linear-gradient(to right, rgb(255,255,255), rgb(224,224,224), rgb(158,158,158), rgb(117,117,117), rgb(141,110,99), rgb(216,67,21), rgb(255,87,34), rgb(255,171,145), rgb(255,204,2), rgb(255,245,157))",
                    }}
                  />
                  <div className="flex justify-between w-full md:w-64 text-xs text-zinc-400">
                    <span>低</span>
                    <span>高</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
