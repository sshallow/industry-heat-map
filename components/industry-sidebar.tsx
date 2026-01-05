"use client"

import type React from "react"

import { useState } from "react"
import { GripVertical, ChevronUp, ChevronDown } from "lucide-react"

interface IndustrySidebarProps {
  industries: string[]
  onReorder: (newOrder: number[]) => void
  onReset: () => void
}

export function IndustrySidebar({ industries, onReorder, onReset }: IndustrySidebarProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
  const [order, setOrder] = useState<number[]>(industries.map((_, i) => i))

  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === index) return

    const newOrder = [...order]
    const draggedItem = newOrder[draggedIndex]
    newOrder.splice(draggedIndex, 1)
    newOrder.splice(index, 0, draggedItem)

    setOrder(newOrder)
    setDraggedIndex(index)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
    onReorder(order)
  }

  const moveToTop = (index: number) => {
    const newOrder = [...order]
    const item = newOrder.splice(index, 1)[0]
    newOrder.unshift(item)
    setOrder(newOrder)
    onReorder(newOrder)
  }

  const moveToBottom = (index: number) => {
    const newOrder = [...order]
    const item = newOrder.splice(index, 1)[0]
    newOrder.push(item)
    setOrder(newOrder)
    onReorder(newOrder)
  }

  return (
    <div className="h-full flex flex-col bg-zinc-900/50 border-r border-zinc-800">
      <div className="p-4 border-b border-zinc-800">
        <h3 className="font-semibold text-white text-sm mb-2">行业排序</h3>
        <p className="text-xs text-zinc-400 mb-3">拖拽调整顺序</p>
        <button
          onClick={onReset}
          className="w-full text-xs py-2 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
        >
          恢复原始顺序
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {order.map((originalIndex, displayIndex) => (
          <div
            key={originalIndex}
            draggable
            onDragStart={() => handleDragStart(displayIndex)}
            onDragOver={(e) => handleDragOver(e, displayIndex)}
            onDragEnd={handleDragEnd}
            className={`
              group relative flex items-center justify-between gap-2 p-2 rounded-md
              bg-zinc-800/50 hover:bg-zinc-700/50 border border-zinc-700/50
              cursor-grab active:cursor-grabbing transition-all
              ${draggedIndex === displayIndex ? "opacity-50 scale-95" : ""}
            `}
          >
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <GripVertical className="w-3 h-3 text-zinc-500 flex-shrink-0" />
              <span className="text-xs text-white truncate">{industries[originalIndex]}</span>
            </div>

            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => moveToTop(displayIndex)}
                className="p-1 rounded hover:bg-zinc-600 text-zinc-400 hover:text-white transition-colors"
                title="置顶"
              >
                <ChevronUp className="w-3 h-3" />
              </button>
              <button
                onClick={() => moveToBottom(displayIndex)}
                className="p-1 rounded hover:bg-zinc-600 text-zinc-400 hover:text-white transition-colors"
                title="置底"
              >
                <ChevronDown className="w-3 h-3" />
              </button>
              <span className="text-[10px] text-zinc-500 ml-1 w-8 text-right">#{displayIndex + 1}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
