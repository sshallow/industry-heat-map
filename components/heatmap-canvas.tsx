"use client"

import type React from "react"
import { useEffect, useRef, useState, useCallback } from "react"

interface HeatmapProps {
  data: number[][]
  dates: string[]
  industries: string[]
  onCellClick?: (industry: string, date: string, value: number) => void
  xZoomRange?: [number, number]
  yZoomRange?: [number, number]
  onXZoomChange?: (range: [number, number]) => void
  onYZoomChange?: (range: [number, number]) => void
}

export function HeatmapCanvas({
  data,
  dates,
  industries,
  onCellClick,
  xZoomRange = [0, 100],
  yZoomRange = [0, 100],
  onXZoomChange,
  onYZoomChange,
}: HeatmapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [hoveredCell, setHoveredCell] = useState<{ x: number; y: number } | null>(null)
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [dragStartZoom, setDragStartZoom] = useState({ x: [0, 100], y: [0, 100] })

  const xStart = Math.floor((xZoomRange[0] / 100) * dates.length)
  const xEnd = Math.ceil((xZoomRange[1] / 100) * dates.length)
  const yStart = Math.floor((yZoomRange[0] / 100) * industries.length)
  const yEnd = Math.ceil((yZoomRange[1] / 100) * industries.length)

  const visibleDates = dates.slice(xStart, xEnd)
  const visibleIndustries = industries.slice(yStart, yEnd)
  const visibleData = data.slice(yStart, yEnd).map((row) => row.slice(xStart, xEnd))

  const getColor = (value: number, min: number, max: number) => {
    const normalized = (value - min) / (max - min)

    const colors = [
      { stop: 0, color: [255, 255, 255] },
      { stop: 0.067, color: [245, 245, 245] },
      { stop: 0.133, color: [224, 224, 224] },
      { stop: 0.2, color: [189, 189, 189] },
      { stop: 0.267, color: [158, 158, 158] },
      { stop: 0.333, color: [117, 117, 117] },
      { stop: 0.4, color: [141, 110, 99] },
      { stop: 0.467, color: [216, 67, 21] },
      { stop: 0.533, color: [255, 87, 34] },
      { stop: 0.6, color: [255, 112, 67] },
      { stop: 0.667, color: [255, 138, 101] },
      { stop: 0.733, color: [255, 171, 145] },
      { stop: 0.8, color: [255, 204, 2] },
      { stop: 0.867, color: [255, 235, 59] },
      { stop: 0.933, color: [255, 241, 118] },
      { stop: 1, color: [255, 245, 157] },
    ]

    let lower = colors[0]
    let upper = colors[colors.length - 1]

    for (let i = 0; i < colors.length - 1; i++) {
      if (normalized >= colors[i].stop && normalized <= colors[i + 1].stop) {
        lower = colors[i]
        upper = colors[i + 1]
        break
      }
    }

    const range = upper.stop - lower.stop
    const rangeNorm = range === 0 ? 0 : (normalized - lower.stop) / range

    const r = Math.round(lower.color[0] + (upper.color[0] - lower.color[0]) * rangeNorm)
    const g = Math.round(lower.color[1] + (upper.color[1] - lower.color[1]) * rangeNorm)
    const b = Math.round(lower.color[2] + (upper.color[2] - lower.color[2]) * rangeNorm)

    return `rgb(${r}, ${g}, ${b})`
  }

  const values = data.flat()
  const minValue = Math.min(...values)
  const maxValue = Math.max(...values)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()

    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr

    ctx.scale(dpr, dpr)

    const cellWidth = rect.width / visibleDates.length
    const cellHeight = rect.height / visibleIndustries.length

    visibleData.forEach((row, yIndex) => {
      row.forEach((value, xIndex) => {
        const x = xIndex * cellWidth
        const y = yIndex * cellHeight

        ctx.fillStyle = getColor(value, minValue, maxValue)
        ctx.fillRect(x, y, cellWidth, cellHeight)

        ctx.strokeStyle = "rgba(255, 255, 255, 0.1)"
        ctx.lineWidth = 1
        ctx.strokeRect(x, y, cellWidth, cellHeight)

        if (hoveredCell && hoveredCell.x === xIndex && hoveredCell.y === yIndex) {
          ctx.strokeStyle = "rgba(59, 130, 246, 0.8)"
          ctx.lineWidth = 3
          ctx.strokeRect(x, y, cellWidth, cellHeight)
        }
      })
    })
  }, [visibleData, visibleDates.length, visibleIndustries.length, hoveredCell, minValue, maxValue])

  useEffect(() => {
    draw()
  }, [draw])

  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current
      if (canvas) {
        const rect = canvas.getBoundingClientRect()
        setDimensions({ width: rect.width, height: rect.height })
      }
    }

    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return

    if (isDragging) {
      const deltaX = e.clientX - dragStart.x
      const deltaY = e.clientY - dragStart.y

      const rect = canvas.getBoundingClientRect()
      const xDeltaPercent = -(deltaX / rect.width) * 100
      const yDeltaPercent = -(deltaY / rect.height) * 100

      const xRange = dragStartZoom.x[1] - dragStartZoom.x[0]
      const yRange = dragStartZoom.y[1] - dragStartZoom.y[0]

      let newXStart = dragStartZoom.x[0] + xDeltaPercent
      let newXEnd = dragStartZoom.x[1] + xDeltaPercent
      let newYStart = dragStartZoom.y[0] + yDeltaPercent
      let newYEnd = dragStartZoom.y[1] + yDeltaPercent

      if (newXStart < 0) {
        newXStart = 0
        newXEnd = xRange
      } else if (newXEnd > 100) {
        newXEnd = 100
        newXStart = 100 - xRange
      }

      if (newYStart < 0) {
        newYStart = 0
        newYEnd = yRange
      } else if (newYEnd > 100) {
        newYEnd = 100
        newYStart = 100 - yRange
      }

      onXZoomChange?.([newXStart, newXEnd])
      onYZoomChange?.([newYStart, newYEnd])
      return
    }

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const cellWidth = rect.width / visibleDates.length
    const cellHeight = rect.height / visibleIndustries.length

    const cellX = Math.floor(x / cellWidth)
    const cellY = Math.floor(y / cellHeight)

    if (cellX >= 0 && cellX < visibleDates.length && cellY >= 0 && cellY < visibleIndustries.length) {
      setHoveredCell({ x: cellX, y: cellY })
    } else {
      setHoveredCell(null)
    }
  }

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault()

    const delta = e.deltaY > 0 ? 1.1 : 0.9
    const xRange = xZoomRange[1] - xZoomRange[0]
    const yRange = yZoomRange[1] - yZoomRange[0]

    const newXRange = Math.min(100, Math.max(5, xRange * delta))
    const newYRange = Math.min(100, Math.max(5, yRange * delta))

    const xCenter = (xZoomRange[0] + xZoomRange[1]) / 2
    const yCenter = (yZoomRange[0] + yZoomRange[1]) / 2

    let newXStart = xCenter - newXRange / 2
    let newXEnd = xCenter + newXRange / 2
    let newYStart = yCenter - newYRange / 2
    let newYEnd = yCenter + newYRange / 2

    if (newXStart < 0) {
      newXStart = 0
      newXEnd = newXRange
    } else if (newXEnd > 100) {
      newXEnd = 100
      newXStart = 100 - newXRange
    }

    if (newYStart < 0) {
      newYStart = 0
      newYEnd = newYRange
    } else if (newYEnd > 100) {
      newYEnd = 100
      newYStart = 100 - newYRange
    }

    onXZoomChange?.([newXStart, newXEnd])
    onYZoomChange?.([newYStart, newYEnd])
  }

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 0) {
      setIsDragging(true)
      setDragStart({ x: e.clientX, y: e.clientY })
      setDragStartZoom({ x: [...xZoomRange], y: [...yZoomRange] })
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const touch = e.touches[0]
    const x = touch.clientX - rect.left
    const y = touch.clientY - rect.top

    const cellWidth = rect.width / visibleDates.length
    const cellHeight = rect.height / visibleIndustries.length

    const cellX = Math.floor(x / cellWidth)
    const cellY = Math.floor(y / cellHeight)

    if (cellX >= 0 && cellX < visibleDates.length && cellY >= 0 && cellY < visibleIndustries.length) {
      setHoveredCell({ x: cellX, y: cellY })
    } else {
      setHoveredCell(null)
    }
  }

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!hoveredCell || !onCellClick || isDragging) return

    const value = visibleData[hoveredCell.y][hoveredCell.x]
    const industry = visibleIndustries[hoveredCell.y]
    const date = visibleDates[hoveredCell.x]

    onCellClick(industry, date, value)
  }

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        className={`w-full h-full touch-none ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
        style={{ width: "100%", height: "100%" }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => {
          setHoveredCell(null)
          setIsDragging(false)
        }}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onClick={handleClick}
        onWheel={handleWheel}
        onTouchMove={handleTouchMove}
        onTouchEnd={() => setHoveredCell(null)}
      />
      {hoveredCell && !isDragging && (
        <div
          className="absolute bg-zinc-900/95 text-white px-3 py-2 rounded-lg text-sm pointer-events-none shadow-lg border border-zinc-700 z-10"
          style={{
            left: Math.min((hoveredCell.x / visibleDates.length) * dimensions.width + 10, dimensions.width - 200),
            top: (hoveredCell.y / visibleIndustries.length) * dimensions.height + 10,
          }}
        >
          <div className="font-semibold text-blue-400">{visibleIndustries[hoveredCell.y]}</div>
          <div className="text-zinc-400 text-xs">{visibleDates[hoveredCell.x]}</div>
          <div className="text-white font-mono">Z-Score: {visibleData[hoveredCell.y][hoveredCell.x].toFixed(2)}</div>
        </div>
      )}
    </div>
  )
}
