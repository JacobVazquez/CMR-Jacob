'use client'
import React, { useState } from 'react'
import { Info } from 'lucide-react'

interface InputProps {
  label?: string
  helperText?: string
  error?: string
  type?: string
  value?: string
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  placeholder?: string
  prefix?: string
  showInfo?: boolean
  infoTip?: string
  id?: string
  name?: string
  required?: boolean
  disabled?: boolean
}

export function Input({
  label,
  helperText,
  error,
  type = 'text',
  value,
  onChange,
  placeholder,
  prefix,
  showInfo = false,
  infoTip,
  id,
  name,
  required = false,
  disabled = false,
}: InputProps) {
  const [showTooltip, setShowTooltip] = useState(false)
  const inputId = id || name || Math.random().toString(36).slice(2)

  return (
    <div className="flex flex-col gap-1 w-full">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {prefix && (
          <span className="absolute left-3 text-gray-500 dark:text-gray-400 text-sm select-none">
            {prefix}
          </span>
        )}
        <input
          id={inputId}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          className={[
            'w-full rounded-xl border bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100',
            'placeholder:text-gray-400 dark:placeholder:text-gray-500',
            'transition-all duration-200 focus:outline-none focus:ring-2',
            'min-h-[44px] px-4 py-2 text-sm',
            prefix ? 'pl-10' : '',
            showInfo ? 'pr-10' : '',
            error
              ? 'border-red-400 focus:ring-red-400 dark:border-red-500'
              : 'border-gray-300 dark:border-gray-600 focus:ring-[#5fd08a] focus:border-[#5fd08a]',
            disabled ? 'opacity-50 cursor-not-allowed bg-gray-50 dark:bg-gray-900' : '',
          ].join(' ')}
        />
        {showInfo && infoTip && (
          <div className="absolute right-3 flex items-center">
            <div className="relative">
              <button
                type="button"
                onMouseEnter={() => setShowTooltip(true)}
                onMouseLeave={() => setShowTooltip(false)}
                onFocus={() => setShowTooltip(true)}
                onBlur={() => setShowTooltip(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 focus:outline-none"
                aria-label="Información adicional"
              >
                <Info size={14} />
              </button>
              {showTooltip && (
                <div className="absolute right-0 bottom-6 z-50 w-48 rounded-lg bg-gray-900 dark:bg-gray-700 text-white text-xs px-3 py-2 shadow-lg">
                  Consejo: {infoTip}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
      {helperText && !error && <p className="text-xs text-gray-500 dark:text-gray-400">{helperText}</p>}
    </div>
  )
}

export default Input
