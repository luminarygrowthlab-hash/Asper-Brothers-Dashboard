'use client'

import { useState, useRef, useEffect, DragEvent } from 'react'
import { Description, Add } from '@mui/icons-material'

export interface CSVData {
  headers: string[]
  rows: string[][]
}

interface UploadModalProps {
  isOpen: boolean
  onClose: () => void
  onFileSelected: (file: File, csvData: CSVData) => void
}

export const UploadModal = ({ isOpen, onClose, onFileSelected }: UploadModalProps) => {
  const [isDragging, setIsDragging] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(null)
      setIsDragging(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }, [isOpen])

  const parseCSV = async (file: File): Promise<CSVData> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      
      reader.onload = (e) => {
        try {
          const text = e.target?.result as string
          const lines = text.split('\n').filter(line => line.trim() !== '')
          
          if (lines.length === 0) {
            reject(new Error('CSV file is empty'))
            return
          }

          const parseCSVLine = (line: string): string[] => {
            const result: string[] = []
            let current = ''
            let inQuotes = false
            
            for (let i = 0; i < line.length; i++) {
              const char = line[i]
              
              if (char === '"') {
                if (inQuotes && line[i + 1] === '"') {
                  current += '"'
                  i++
                } else {
                  inQuotes = !inQuotes
                }
              } else if (char === ',' && !inQuotes) {
                result.push(current.trim())
                current = ''
              } else {
                current += char
              }
            }
            result.push(current.trim())
            return result
          }

          const headers = parseCSVLine(lines[0])
          const rows = lines.slice(1).map(parseCSVLine)

          resolve({ headers, rows })
        } catch (error) {
          reject(error)
        }
      }
      
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsText(file)
    })
  }

  if (!isOpen) return null

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      const file = files[0]
      if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
        setSelectedFile(file)
        try {
          const csvData = await parseCSV(file)
          onFileSelected(file, csvData)
        } catch (error) {
          console.error('Error parsing CSV:', error)
        }
      }
    }
  }

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
        setSelectedFile(file)
        try {
          const csvData = await parseCSV(file)
          onFileSelected(file, csvData)
        } catch (error) {
          console.error('Error parsing CSV:', error)
        }
      }
    }
  }

  const handleClickUpload = () => {
    fileInputRef.current?.click()
  }

  const handleContinue = async () => {
    if (selectedFile) {
      try {
        const csvData = await parseCSV(selectedFile)
        onFileSelected(selectedFile, csvData)
        setSelectedFile(null)
        onClose()
      } catch (error) {
        console.error('Error parsing CSV:', error)
      }
    }
  }

  const handleCancel = () => {
    setSelectedFile(null)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div 
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={handleCancel}
      />
      <div className="relative flex flex-col items-center justify-center px-8 py-6 gap-6 w-[600px] bg-white rounded-[24px] shadow-[0px_1px_18px_rgba(0,0,0,0.12),0px_6px_10px_rgba(0,0,0,0.14),0px_3px_5px_-1px_rgba(0,0,0,0.2)]">
        <div className="flex flex-col items-start gap-6 w-full">
          <h2 className="font-roboto font-bold text-[24px] leading-[100%] text-black">
            Upload document
          </h2>

          <div
            className={`w-full border-2 border-dashed rounded-[12px] p-8 flex flex-col items-center justify-center gap-4 cursor-pointer transition-colors ${
              isDragging 
                ? 'border-[#63BAFF] bg-[#63BAFF]/5' 
                : 'border-[rgba(204,204,204,0.5)] bg-white hover:border-[#63BAFF] hover:bg-[#63BAFF]/5'
            }`}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={handleClickUpload}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileInputChange}
              className="hidden"
            />
            <div className="flex flex-col items-center gap-2">
              <div className="relative">
                <Description 
                  sx={{ 
                    width: '48px', 
                    height: '48px', 
                    color: '#63BAFF' 
                  }} 
                />
                <Add 
                  sx={{ 
                    width: '20px', 
                    height: '20px', 
                    color: '#63BAFF',
                    position: 'absolute',
                    bottom: '-4px',
                    right: '-4px',
                    backgroundColor: 'white',
                    borderRadius: '50%'
                  }} 
                />
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="font-roboto font-normal text-sm leading-[20px] text-[#63BAFF]">
                  Click to upload
                </span>
                <span className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                  or drag and drop
                </span>
              </div>
              <span className="font-roboto font-normal text-xs leading-[16px] text-[#6B7280]">
                CSV files only
              </span>
            </div>
            {selectedFile && (
              <div className="mt-2 px-4 py-2 bg-[#63BAFF]/10 rounded-[8px]">
                <span className="font-roboto font-normal text-sm text-[#63BAFF]">
                  {selectedFile.name}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-row items-start justify-end gap-6 w-full pt-4">
            <button
              type="button"
              onClick={handleCancel}
              className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-white border border-black rounded-[120px] cursor-pointer"
            >
              <span className="font-roboto font-medium text-sm leading-[26px] tracking-[0.46px] text-black">
                Cancel
              </span>
            </button>
            <button
              type="button"
              onClick={handleContinue}
              disabled={!selectedFile}
              className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-[#63BAFF] rounded-[120px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="font-roboto font-bold text-sm leading-[26px] tracking-[0.46px] text-white">
                Continue
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

