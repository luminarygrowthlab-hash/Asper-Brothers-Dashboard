'use client'

import { useState } from 'react'
import { Upload } from '@mui/icons-material'
import { supabase } from '@/lib/supabase'
import { PageContainer } from '@/components/PageContainer'
import { UploadModal, CSVData } from '@/components/UploadModal'
import { CSVMappingModal } from '@/components/CSVMappingModal'
import { PreviewModal } from '@/components/PreviewModal'
import toast from 'react-hot-toast'

interface FormData {
  date: string
  unitName: string
  location: string
  production: string
  uptime: string
  efficiency: string
  energy: string
  temperature: string
  external_temperature: string
  humidity: string
}

export default function AdminPage() {
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [isMappingModalOpen, setIsMappingModalOpen] = useState(false)
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false)
  const [csvData, setCsvData] = useState<CSVData | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewFormData, setPreviewFormData] = useState<FormData | null>(null)

  const handleUploadClick = () => {
    setIsUploadModalOpen(true)
  }

  const handleFileSelected = (file: File, data: CSVData) => {
    setSelectedFile(file)
    setCsvData(data)
    setIsUploadModalOpen(false)
    setIsMappingModalOpen(true)
  }

  const handleMappingConfirm = (formData: FormData) => {
    setPreviewFormData(formData)
    setIsMappingModalOpen(false)
    setIsPreviewModalOpen(true)
  }

  const handlePreviewConfirm = async () => {
    if (!previewFormData) return

    try {
      const unitName = previewFormData.unitName.trim()
      const date = previewFormData.date
      const production = parseFloat(previewFormData.production) || 0
      const uptime = parseFloat(previewFormData.uptime) || 0
      const efficiency = parseFloat(previewFormData.efficiency) || 0
      const energy = parseFloat(previewFormData.energy) || 0
      const temperature = parseFloat(previewFormData.temperature) || 0
      const external_temperature = previewFormData.external_temperature ? parseFloat(previewFormData.external_temperature) : null
      const humidity = previewFormData.humidity ? parseFloat(previewFormData.humidity) : null

      if (!unitName) {
        toast.error('Unit name is required')
        return
      }

      if (!date) {
        toast.error('Date is required')
        return
      }

      const { data: units, error: unitsError } = await supabase
        .from('units')
        .select('id')
        .eq('unit_name', unitName)
        .limit(1)

      if (unitsError) {
        console.error('Error finding unit:', unitsError)
        toast.error('Error finding unit')
        return
      }

      if (!units || units.length === 0) {
        toast.error(`Unit "${unitName}" not found`)
        return
      }

      const unitId = units[0].id

      const { error: insertError } = await supabase
        .from('unit_daily_data')
        .upsert({
          unit_id: unitId,
          date: date,
          production_liters: production,
          uptime: uptime,
          efficiency: efficiency,
          energy_kwh: energy,
          temperature: temperature,
          external_temperature: external_temperature,
          humidity: humidity,
        }, {
          onConflict: 'unit_id,date'
        })

      if (insertError) {
        console.error('Error inserting data:', insertError)
        toast.error('Failed to save data')
        return
      }

      const { error: summaryPerUnitError } = await supabase.rpc('update_summary_per_unit', {
        p_unit_id: unitId
      })

      if (summaryPerUnitError) {
        console.error('Error updating summary_per_unit:', summaryPerUnitError)
        toast.error('Data saved but failed to update unit summary')
      }

      const { error: anomaliesError } = await supabase.rpc('detect_unit_anomalies', {
        p_unit_id: unitId,
        p_date: date
      })

      if (anomaliesError) {
        console.error('Error detecting anomalies:', anomaliesError)
      }

      const { error: summaryGlobalError } = await supabase.rpc('update_summary_global')

      if (summaryGlobalError) {
        console.error('Error updating summary_global:', summaryGlobalError)
        toast.error('Data saved but failed to update global summary')
      }

      if (!summaryPerUnitError && !summaryGlobalError) {
        toast.success('Data saved successfully!')
      } else {
        toast.success('Data saved, but some summaries may need manual update')
      }

      setIsPreviewModalOpen(false)
      setPreviewFormData(null)
      setCsvData(null)
      setSelectedFile(null)
    } catch (error) {
      console.error('Error processing upload:', error)
      toast.error('An error occurred while processing the upload')
    }
  }

  const handlePreviewClose = () => {
    setIsPreviewModalOpen(false)
    setPreviewFormData(null)
    setIsMappingModalOpen(true)
  }

  const handleMappingClose = () => {
    setIsMappingModalOpen(false)
    setCsvData(null)
    setSelectedFile(null)
    setPreviewFormData(null)
  }

  return (
    <>
      <div className="flex-1 bg-[#F3F4F6] overflow-y-auto">
        <PageContainer>
          <div className="flex flex-col items-start gap-8 w-full">
            <h1 className="font-poppins font-medium text-2xl leading-[125%] text-black">
              Data upload
            </h1>

            <div className="bg-white border border-[rgba(204,204,204,0.5)] rounded-[24px] p-8 w-full max-w-[600px]">
              <p className="font-poppins font-normal text-sm leading-[125%] text-black mb-6 text-center">
                Upload CSVs with columns: Unit ID, Location, Production (L), Uptime (%), Energy (kWh).
              </p>
              
              <div className="flex justify-center">
                <button
                  onClick={handleUploadClick}
                  className="flex items-center justify-center gap-2 px-6 py-4 bg-[#63BAFF] text-white rounded-[12px] font-roboto font-normal text-sm hover:bg-[#4fa8e8] transition-colors min-h-[48px]"
                >
                  <Upload sx={{ width: '20px', height: '20px' }} />
                  Upload
                </button>
              </div>
            </div>
          </div>
        </PageContainer>
      </div>
      <UploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onFileSelected={handleFileSelected}
      />
      <CSVMappingModal
        isOpen={isMappingModalOpen}
        onClose={handleMappingClose}
        onConfirm={handleMappingConfirm}
        csvData={csvData}
      />
      <PreviewModal
        isOpen={isPreviewModalOpen}
        onClose={handlePreviewClose}
        onConfirm={handlePreviewConfirm}
        formData={previewFormData}
      />
    </>
  )
}

