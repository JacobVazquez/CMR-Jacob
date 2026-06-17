'use client'
import React, { useState, useRef } from 'react'

type Position = 'top' | 'bottom' | 'left' | 'right'

interface TooltipProps {
  content: string
  position?: Position
  children: React.ReactNode
}

const positionClasses: Record<Position, string> = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left: 'right-full top-1/2 -translate-y-1/2 mr-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
}

export function Tooltip({ content, position = 'top', children }: TooltipProps) {
  const [visible, setVisible] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const show = () => {
    timer.current = setTimeout(() => setVisible(true), 300)
  }

  const hide = () => {
    if (timer.current) clearTimeout(timer.current)
    setVisible(false)
  }

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {visible && (
        <div className={[
          'absolute z-50 whitespace-nowrap rounded-lg',
          'bg-gray-900 dark:bg-gray-700 text-white text-sm px-3 py-2',
          'shadow-lg pointer-events-none',
          positionClasses[position],
        ].join(' ')}>
          {content}
        </div>
      )}
    </div>
  )
}

export default Tooltip
