import React from 'react'
import { Button } from './Button'

interface PageHeaderProps {
  title: string
  icon: React.ComponentType<{ size?: number; className?: string }>
  iconColor: string
  subtitle?: string
  actionLabel?: string
  onAction?: () => void
}

export function PageHeader({ title, icon: Icon, iconColor, subtitle, actionLabel, onAction }: PageHeaderProps) {
  return (
    <div className="flex items-start justify-between pb-4 mb-6 border-b border-gray-200 dark:border-gray-700">
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 ${iconColor}`}>
          <Icon size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{title}</h1>
          {subtitle && <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {actionLabel && onAction && (
        <Button variant="primary" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  )
}

export default PageHeader
