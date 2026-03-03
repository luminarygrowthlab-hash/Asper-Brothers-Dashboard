'use client'

import { useState } from 'react'

interface ExportModalProps {
  isOpen: boolean
  onClose: () => void
  onGenerate: (format: 'PDF' | 'CSV') => void
}

export const ExportModal = ({ isOpen, onClose, onGenerate }: ExportModalProps) => {
  const [selectedFormat, setSelectedFormat] = useState<'PDF' | 'CSV'>('CSV')

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div 
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={onClose}
      />
      <div className="relative flex flex-col items-center justify-center px-8 py-6 gap-6 w-[444px] h-[290px] bg-white rounded-[24px] shadow-[0px_1px_18px_rgba(0,0,0,0.12),0px_6px_10px_rgba(0,0,0,0.14),0px_3px_5px_-1px_rgba(0,0,0,0.2)]">
        <div className="flex flex-col items-start gap-6 w-[380px] h-[242px]">
          <h2 className="font-roboto font-bold text-[24px] leading-[100%] text-black">
            Export Data
          </h2>
          
          <p className="w-[380px] h-8 font-roboto font-normal text-base leading-[200%] tracking-[-0.005em] text-[rgba(0,0,0,0.75)]">
            Choose format and range to download.
          </p>

          <div className="flex flex-row items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedFormat('PDF')}
              className={`flex items-center justify-center w-6 h-6 border rounded-full ${
                selectedFormat === 'PDF' 
                  ? 'border-[#63BAFF]' 
                  : 'border-[#1F2937] opacity-20'
              }`}
            >
              {selectedFormat === 'PDF' && (
                <div className="w-4 h-4 bg-[#63BAFF] rounded-full flex-shrink-0" />
              )}
            </button>
            <label 
              onClick={() => setSelectedFormat('PDF')}
              className="font-inter font-bold text-sm leading-[20px] text-[#1F2937] cursor-pointer"
            >
              PDF
            </label>
          </div>

          <div className="flex flex-row items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedFormat('CSV')}
              className={`flex items-center justify-center w-6 h-6 border rounded-full ${
                selectedFormat === 'CSV' 
                  ? 'border-[#63BAFF]' 
                  : 'border-[#1F2937] opacity-20'
              }`}
            >
              {selectedFormat === 'CSV' && (
                <div className="w-4 h-4 bg-[#63BAFF] rounded-full flex-shrink-0" />
              )}
            </button>
            <label 
              onClick={() => setSelectedFormat('CSV')}
              className="font-inter font-bold text-sm leading-[20px] text-[#1F2937] cursor-pointer"
            >
              CSV
            </label>
          </div>

          <div className="flex flex-row items-start gap-6 w-[380px] h-[42px]">
            <button
              type="button"
              onClick={onClose}
              className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-white border border-black rounded-[120px] cursor-pointer"
            >
              <span className="font-roboto font-medium text-sm leading-[26px] tracking-[0.46px] text-black">
                Cancel
              </span>
            </button>
            <button
              type="button"
              onClick={() => onGenerate(selectedFormat)}
              className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-[#63BAFF] rounded-[120px] cursor-pointer"
            >
              <span className="font-roboto font-bold text-sm leading-[26px] tracking-[0.46px] text-white">
                Generate
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

