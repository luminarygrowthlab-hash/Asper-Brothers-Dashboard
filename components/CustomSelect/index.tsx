'use client'

import { useState, useRef, useEffect } from 'react'

interface CustomSelectOption {
  value: string
  label: string
}

interface CustomSelectProps {
  value: string
  onChange: (value: string) => void
  options: CustomSelectOption[]
  className?: string
  width?: string
  placeholder?: string
  disabled?: boolean
  variant?: 'default' | 'compact'
}

export const CustomSelect = ({
  value,
  onChange,
  options,
  className = '',
  width,
  placeholder,
  disabled = false,
  variant = 'default',
}: CustomSelectProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const widthStyle = width ? { width } : {}
  const isCompact = variant === 'compact'
  
  const selectedOption = options.find((opt) => opt.value === value) || options[0]
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])
  
  const containerClasses = isCompact
    ? `relative flex items-center bg-white border border-[rgba(204,204,204,0.5)] rounded ${className}`
    : `relative flex items-center h-[48px] bg-white border border-[rgba(204,204,204,0.5)] rounded-[120px] ${className}`
  
  const buttonClasses = isCompact
    ? 'w-full h-full px-2 py-1 bg-transparent border-none outline-none font-roboto font-normal text-[12px] leading-[166%] tracking-[0.4px] text-[rgba(0,0,0,0.87)] cursor-pointer pr-6 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between'
    : 'w-full h-full px-4 py-3 bg-transparent border-none outline-none font-roboto font-normal text-[14px] leading-[24px] text-[#1F2937] cursor-pointer pr-8 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between'
  
  const iconClasses = isCompact
    ? `w-4 h-4 text-[rgba(0,0,0,0.87)] transition-transform ${isOpen ? 'rotate-180' : ''}`
    : `w-5 h-5 text-[#1F2937] transition-transform ${isOpen ? 'rotate-180' : ''}`
  
  const menuClasses = isCompact
    ? 'absolute top-full left-0 right-0 mt-1 bg-white border border-[rgba(204,204,204,0.5)] rounded shadow-lg z-50 max-h-[200px] overflow-y-auto'
    : 'absolute top-full left-0 right-0 mt-1 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] shadow-lg z-50 max-h-[200px] overflow-y-auto'
  
  const optionClasses = isCompact
    ? 'px-2 py-1 font-roboto font-normal text-[12px] leading-[166%] tracking-[0.4px] text-[rgba(0,0,0,0.87)] cursor-pointer hover:bg-[rgba(99,186,255,0.1)] transition-colors'
    : 'px-4 py-3 font-roboto font-normal text-[14px] leading-[24px] text-[#1F2937] cursor-pointer hover:bg-[rgba(99,186,255,0.1)] transition-colors'
  
  const handleSelect = (optionValue: string) => {
    onChange(optionValue)
    setIsOpen(false)
  }
  
  return (
    <div 
      ref={containerRef}
      className={containerClasses}
      style={widthStyle}
    >
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={buttonClasses}
      >
        <span>{selectedOption?.label || placeholder || 'Select...'}</span>
        <svg
          className={iconClasses}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      
      {isOpen && (
        <div className={menuClasses}>
          {options.map((option) => (
            <div
              key={option.value}
              onClick={() => handleSelect(option.value)}
              className={`${optionClasses} ${value === option.value ? 'bg-[rgba(99,186,255,0.15)]' : ''}`}
            >
              {option.label}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

