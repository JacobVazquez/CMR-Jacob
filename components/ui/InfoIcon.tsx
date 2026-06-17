'use client'
import React from 'react'
import { Info } from 'lucide-react'
import { Tooltip } from './Tooltip'

interface InfoIconProps {
  tip: string
}

export function InfoIcon({ tip }: InfoIconProps) {
  return (
    <Tooltip content={`Consejo: ${tip}`} position="top">
      <span className="inline-flex items-center text-gray-400 cursor-help">
        <Info size={14} />
      </span>
    </Tooltip>
  )
}

export default InfoIcon
