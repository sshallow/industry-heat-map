"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"

interface SliderZoomProps {
  start: number
  end: number
  onChange: (start: number, end: number) => void
  orientation?: "horizontal" | "vertical"
}

export function SliderZoom({ start, end, onChange, orientation = "horizontal" }: SliderZoomProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState<"start" | "end" | "middle" | null>(null)
  const [dragStartPos, setDragStartPos] = useState(0)
  const [dragStartValues, setDragStartValues] = useState({ start: 0, end: 0 })

  const isHorizontal = orientation === "horizontal"

  const handleMouseDown = (e: React.MouseEvent, type: "start" | "end" | "middle") => {
    e.preventDefault()
    e.stopPropagation()
    setDragging(type)
    setDragStartPos(isHorizontal ? e.clientX : e.clientY)
    setDragStartValues({ start, end })
  }

  const handleTouchStart = (e: React.TouchEvent, type: "start" | "end" | "middle") => {
    e.preventDefault()
    e.stopPropagation()
    setDragging(type)
    const touch = e.touches[0]
    setDragStartPos(isHorizontal ? touch.clientX : touch.clientY)
    setDragStartValues({ start, end })
  }

  useEffect(() => {
    if (!dragging || !containerRef.current) return

    const handleMove = (pos: number) => {
      const container = containerRef.current
      if (!container) return

      const rect = container.getBoundingClientRect()
      const size = isHorizontal ? rect.width : rect.height
      const deltaPercent = ((pos - dragStartPos) / size) * 100

      if (dragging === "start") {
        const newStart = Math.max(0, Math.min(dragStartValues.start + deltaPercent, dragStartValues.end - 1))
        onChange(newStart, end)
      } else if (dragging === "end") {
        const newEnd = Math.min(100, Math.max(dragStartValues.end + deltaPercent, dragStartValues.start + 1))
        onChange(start, newEnd)
      } else if (dragging === "middle") {
        const range = dragStartValues.end - dragStartValues.start
        let newStart = dragStartValues.start + deltaPercent
        let newEnd = dragStartValues.end + deltaPercent

        if (newStart < 0) {
          newStart = 0
          newEnd = range
        } else if (newEnd > 100) {
          newEnd = 100
          newStart = 100 - range
        }

        onChange(newStart, newEnd)
      }
    }

    const handleMouseMove = (e: MouseEvent) => {
      handleMove(isHorizontal ? e.clientX : e.clientY)
    }

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0]
      handleMove(isHorizontal ? touch.clientX : touch.clientY)
    }

    const handleEnd = () => {
      setDragging(null)
    }

    document.addEventListener("mousemove", handleMouseMove)
    document.addEventListener("mouseup", handleEnd)
    document.addEventListener("touchmove", handleTouchMove)
    document.addEventListener("touchend", handleEnd)

    return () => {
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleEnd)
      document.removeEventListener("touchmove", handleTouchMove)
      document.removeEventListener("touchend", handleEnd)
    }
  }, [dragging, dragStartPos, dragStartValues, start, end, onChange, isHorizontal])

  if (isHorizontal) {
    return (
      <div className="w-full h-8 relative">
        <div ref={containerRef} className="absolute inset-0 bg-zinc-800/50 rounded cursor-pointer">
          <div
            className="absolute inset-y-0 bg-blue-500/20 border-x-2 border-blue-500/60 cursor-move hover:bg-blue-500/30 transition-colors"
            style={{
              left: `${start}%`,
              right: `${100 - end}%`,
            }}
            onMouseDown={(e) => handleMouseDown(e, "middle")}
            onTouchStart={(e) => handleTouchStart(e, "middle")}
          />
          <div
            className="absolute top-0 bottom-0 w-3 bg-blue-500 cursor-ew-resize hover:bg-blue-400 transition-colors rounded-l"
            style={{ left: `${start}%`, transform: "translateX(-50%)" }}
            onMouseDown={(e) => handleMouseDown(e, "start")}
            onTouchStart={(e) => handleTouchStart(e, "start")}
          />
          <div
            className="absolute top-0 bottom-0 w-3 bg-blue-500 cursor-ew-resize hover:bg-blue-400 transition-colors rounded-r"
            style={{ left: `${end}%`, transform: "translateX(-50%)" }}
            onMouseDown={(e) => handleMouseDown(e, "end")}
            onTouchStart={(e) => handleTouchStart(e, "end")}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="h-full w-8 relative">
      <div ref={containerRef} className="absolute inset-0 bg-zinc-800/50 rounded cursor-pointer">
        <div
          className="absolute inset-x-0 bg-blue-500/20 border-y-2 border-blue-500/60 cursor-move hover:bg-blue-500/30 transition-colors"
          style={{
            top: `${start}%`,
            bottom: `${100 - end}%`,
          }}
          onMouseDown={(e) => handleMouseDown(e, "middle")}
          onTouchStart={(e) => handleTouchStart(e, "middle")}
        />
        <div
          className="absolute left-0 right-0 h-3 bg-blue-500 cursor-ns-resize hover:bg-blue-400 transition-colors rounded-t"
          style={{ top: `${start}%`, transform: "translateY(-50%)" }}
          onMouseDown={(e) => handleMouseDown(e, "start")}
          onTouchStart={(e) => handleTouchStart(e, "start")}
        />
        <div
          className="absolute left-0 right-0 h-3 bg-blue-500 cursor-ns-resize hover:bg-blue-400 transition-colors rounded-b"
          style={{ top: `${end}%`, transform: "translateY(-50%)" }}
          onMouseDown={(e) => handleMouseDown(e, "end")}
          onTouchStart={(e) => handleTouchStart(e, "end")}
        />
      </div>
    </div>
  )
}
