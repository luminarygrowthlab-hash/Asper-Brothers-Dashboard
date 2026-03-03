'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { CSVData } from '@/components/UploadModal'
import { supabase } from '@/lib/supabase'
import { handleSupabaseError } from '@/lib/supabase-error'

interface Mapping {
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

const csvMappingSchema = yup.object({
  date: yup.string().required('Date is required'),
  unitName: yup.string().required('Unit name is required'),
  location: yup.string().default(''),
  production: yup.string().required('Production is required'),
  uptime: yup.string().required('Uptime is required'),
  efficiency: yup.string().required('Efficiency is required'),
  energy: yup.string().required('Energy is required'),
  temperature: yup.string().required('Internal temperature is required'),
  external_temperature: yup.string().default(''),
  humidity: yup.string().default(''),
})

type FormData = yup.InferType<typeof csvMappingSchema>

interface CSVMappingModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (data: FormData) => void
  csvData: CSVData | null
}

const autoMapColumn = (headers: string[], patterns: string[]): string => {
  for (const pattern of patterns) {
    const found = headers.find(header => 
      header.toLowerCase().includes(pattern.toLowerCase()) ||
      pattern.toLowerCase().includes(header.toLowerCase())
    )
    if (found) return found
  }
  return ''
}

export const CSVMappingModal = ({ isOpen, onClose, onConfirm, csvData }: CSVMappingModalProps) => {
  const [mapping, setMapping] = useState<Mapping>({
    unitName: '',
    location: '',
    production: '',
    uptime: '',
    efficiency: '',
    energy: '',
    temperature: '',
    external_temperature: '',
    humidity: '',
  })
  const [availableUnits, setAvailableUnits] = useState<string[]>([])

  const { register, handleSubmit, reset, formState: { errors, isValid } } = useForm<FormData>({
    resolver: yupResolver(csvMappingSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      unitName: '',
      location: '',
      production: '',
      uptime: '',
      efficiency: '',
      energy: '',
      temperature: '',
      external_temperature: '',
      humidity: '',
    },
    mode: 'onChange',
  })

  useEffect(() => {
    const fetchUnits = async () => {
      try {
        const { data: unitsData, error: unitsError } = await supabase
          .from('units')
          .select('unit_name')
          .order('unit_name', { ascending: true })

        if (unitsError) {
          handleSupabaseError(unitsError)
          return
        }

        if (unitsData) {
          const unitNames = unitsData.map((unit) => unit.unit_name).filter(Boolean) as string[]
          setAvailableUnits(unitNames)
        }
      } catch (error) {
        console.error('Error fetching units:', error)
      }
    }

    if (isOpen) {
      fetchUnits()
    }
  }, [isOpen])

  useEffect(() => {
    if (csvData && csvData.headers.length > 0 && csvData.rows.length > 0) {
      const firstRow = csvData.rows[0]
      const headerIndexMap: Record<string, number> = {}
      csvData.headers.forEach((header, index) => {
        headerIndexMap[header] = index
      })

      const getValue = (columnName: string): string => {
        if (!columnName) return ''
        const index = headerIndexMap[columnName]
        return index !== undefined ? firstRow[index] || '' : ''
      }

      const dateColumn = autoMapColumn(csvData.headers, ['date', 'data', 'day', 'datum'])
      const temperatureColumn = autoMapColumn(csvData.headers, ['temperature', 'temp', 'temp_c', 'temp_celsius', 'internal temperature', 'internal_temp'])
      
      // Find external temperature, but exclude the column already used for internal temperature
      const availableHeadersForExternal = csvData.headers.filter(h => h !== temperatureColumn)
      const externalTemperatureColumn = autoMapColumn(availableHeadersForExternal, ['external temperature', 'external_temp', 'external temp', 'external_temperature', 'ambient temperature', 'ambient_temp'])
      
      const autoMapping: Mapping = {
        unitName: autoMapColumn(csvData.headers, ['unit', 'unit id', 'unit name', 'unit_id', 'unit_name']),
        location: autoMapColumn(csvData.headers, ['location', 'loc', 'place', 'region', 'country']),
        production: autoMapColumn(csvData.headers, ['production', 'prod', 'production (l)', 'production_liters', 'liters']),
        uptime: autoMapColumn(csvData.headers, ['uptime', 'uptime (%)', 'uptime %', 'uptime_percent']),
        efficiency: autoMapColumn(csvData.headers, ['efficiency', 'efficiency (%)', 'efficiency %', 'efficiency_percent', 'eff']),
        energy: autoMapColumn(csvData.headers, ['energy', 'energy (kwh)', 'energy_kwh', 'energy kwh', 'kwh']),
        temperature: temperatureColumn,
        external_temperature: externalTemperatureColumn,
        humidity: autoMapColumn(csvData.headers, ['humidity', 'hum', 'humidity %', 'humidity_percent']),
      }
      
      setMapping(autoMapping)

      const dateValue = dateColumn ? getValue(dateColumn) : new Date().toISOString().split('T')[0]

      reset({
        date: dateValue || new Date().toISOString().split('T')[0],
        unitName: getValue(autoMapping.unitName),
        location: getValue(autoMapping.location),
        production: getValue(autoMapping.production),
        uptime: getValue(autoMapping.uptime),
        efficiency: getValue(autoMapping.efficiency),
        energy: getValue(autoMapping.energy),
        temperature: getValue(autoMapping.temperature),
        external_temperature: getValue(autoMapping.external_temperature),
        humidity: getValue(autoMapping.humidity),
      })
    }
  }, [csvData, reset])

  if (!isOpen || !csvData) return null

  const onSubmit = (data: FormData) => {
    onConfirm(data)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center py-4">
      <div 
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={onClose}
      />
      <div className="relative flex flex-col items-start px-8 py-6 gap-6 w-[600px] bg-white rounded-[24px] shadow-[0px_1px_18px_rgba(0,0,0,0.12),0px_6px_10px_rgba(0,0,0,0.14),0px_3px_5px_-1px_rgba(0,0,0,0.2)] max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col items-start gap-6 w-full">
          <h2 className="font-roboto font-bold text-[24px] leading-[100%] text-black">
            Review and confirm each mapping choice
          </h2>

          <div className="flex flex-col gap-4 w-full">
            <div className="flex flex-col gap-2">
              <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                Date
              </label>
              <input
                {...register('date')}
                type="date"
                lang="en"
                className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
              />
              {errors.date && (
                <span className="text-red-500 text-sm">{errors.date.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                Unit name
              </label>
              <div className="relative">
                <input
                  {...register('unitName')}
                  type="text"
                  list="unit-names"
                  className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                  placeholder="Unit name"
                  autoComplete="off"
                />
                <datalist id="unit-names">
                  {availableUnits.map((unitName) => (
                    <option key={unitName} value={unitName} />
                  ))}
                </datalist>
              </div>
              {errors.unitName && (
                <span className="text-red-500 text-sm">{errors.unitName.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                Location
              </label>
              <input
                {...register('location')}
                type="text"
                className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                placeholder="Location"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                Production (L)
              </label>
              <input
                {...register('production')}
                type="number"
                step="0.01"
                className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                placeholder="Production (L)"
              />
              {errors.production && (
                <span className="text-red-500 text-sm">{errors.production.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                Uptime (%)
              </label>
              <input
                {...register('uptime')}
                type="number"
                step="0.01"
                className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                placeholder="Uptime (%)"
              />
              {errors.uptime && (
                <span className="text-red-500 text-sm">{errors.uptime.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                Efficiency (%)
              </label>
              <input
                {...register('efficiency')}
                type="number"
                step="0.01"
                className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                placeholder="Efficiency (%)"
              />
              {errors.efficiency && (
                <span className="text-red-500 text-sm">{errors.efficiency.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                Energy (kWh)
              </label>
              <input
                {...register('energy')}
                type="number"
                step="0.01"
                className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                placeholder="Energy (kWh)"
              />
              {errors.energy && (
                <span className="text-red-500 text-sm">{errors.energy.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                Internal Temperature
              </label>
              <input
                {...register('temperature')}
                type="number"
                step="0.1"
                className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                placeholder="Internal Temperature"
              />
              {errors.temperature && (
                <span className="text-red-500 text-sm">{errors.temperature.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                External Temperature
              </label>
              <input
                {...register('external_temperature')}
                type="number"
                step="0.1"
                className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                placeholder="External Temperature"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                Humidity
              </label>
              <input
                {...register('humidity')}
                type="number"
                step="0.1"
                className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                placeholder="Humidity"
              />
            </div>
          </div>

          <div className="flex flex-row items-start justify-end gap-6 w-full pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-white border border-black rounded-[120px] cursor-pointer"
            >
              <span className="font-roboto font-medium text-sm leading-[26px] tracking-[0.46px] text-black">
                Go back
              </span>
            </button>
            <button
              type="submit"
              disabled={!isValid}
              className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-[#63BAFF] rounded-[120px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="font-roboto font-bold text-sm leading-[26px] tracking-[0.46px] text-white">
                Continue
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

