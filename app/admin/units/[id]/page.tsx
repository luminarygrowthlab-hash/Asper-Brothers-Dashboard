'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { supabase } from '@/lib/supabase'
import { PageContainer } from '@/components/PageContainer'
import { handleSupabaseError } from '@/lib/supabase-error'
import toast from 'react-hot-toast'
import { invariant } from '@/lib/invariant'
import { ArrowBack } from '@mui/icons-material'
import { Loader } from '@/components/Loader'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { CustomSelect } from '@/components/CustomSelect'
import { InboxOutlined } from '@mui/icons-material'

interface Unit {
  id: string
  unit_name: string
  country: string | null
  region: string | null
  latitude: number | null
  longitude: number | null
  is_active: boolean
  created_at: string
  updated_at: string | null
}

interface UnitData {
  id: string
  unit_name: string
  country: string | null
  region: string | null
  is_active: boolean
}

interface ChartDataPoint {
  date: string
  value: number
}

interface UnitMetrics {
  production: number
  efficiency: number
  uptime: number
  energy: number
  temperature: number
  external_temperature: number | null
  humidity: number | null
}

interface AnomalyData {
  description: string
  anomalyDate: string
  anomalyDayData: {
    production_liters: number
    efficiency: number
    uptime: number
    energy_kwh: number
    temperature: number
  } | null
  previousDayData: {
    production_liters: number
    efficiency: number
    uptime: number
    energy_kwh: number
    temperature: number
  } | null
}

const unitSchema = yup.object({
  unit_name: yup.string().required('Unit name is required'),
  country: yup.string().default(''),
  region: yup.string().default(''),
  latitude: yup.string().default(''),
  longitude: yup.string().default(''),
  is_active: yup.boolean().required(),
})

type UnitFormData = yup.InferType<typeof unitSchema>
type DateRange = 'full' | '7' | '30'
type ChartType = 'liters' | 'temperature' | 'external_temperature' | 'humidity' | 'energy' | 'efficiency'
type TabType = 'performance' | 'settings'

export default function AdminUnitDetailsPage() {
  const router = useRouter()
  const params = useParams()
  const unitId = params.id as string

  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabType>('performance')
  const [unit, setUnit] = useState<Unit | null>(null)
  const [unitData, setUnitData] = useState<UnitData | null>(null)
  const [chartData, setChartData] = useState<ChartDataPoint[]>([])
  const [metrics, setMetrics] = useState<UnitMetrics | null>(null)
  const [dateRange, setDateRange] = useState<DateRange>('30')
  const [anomalyData, setAnomalyData] = useState<AnomalyData | null>(null)
  const [activeChartType, setActiveChartType] = useState<ChartType>('liters')
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
  } = useForm<UnitFormData>({
    resolver: yupResolver(unitSchema),
    defaultValues: {
      unit_name: '',
      country: '',
      region: '',
      latitude: '',
      longitude: '',
      is_active: true,
    },
  })

  useEffect(() => {
    if (!unitId) return

    const fetchUnit = async () => {
      try {
        const { data, error } = await supabase
          .from('units')
          .select('*')
          .eq('id', unitId)
          .single()

        if (error) handleSupabaseError(error)
        invariant(data, 'Unit not found')

        setUnit(data)
        setUnitData({
          id: data.id,
          unit_name: data.unit_name,
          country: data.country,
          region: data.region,
          is_active: data.is_active,
        })
        reset({
          unit_name: data.unit_name,
          country: data.country || '',
          region: data.region || '',
          latitude: data.latitude?.toString() || '',
          longitude: data.longitude?.toString() || '',
          is_active: data.is_active,
        })
        setLoading(false)
      } catch (error) {
        console.error('Error fetching unit:', error)
        toast.error('Failed to load unit')
        router.push('/admin/units')
      } finally {
        setLoading(false)
      }
    }

    fetchUnit()
  }, [unitId, router, reset])

  useEffect(() => {
    if (!unitId || activeTab !== 'performance') return

    const fetchUnitData = async () => {
      try {
        if (dateRange === 'full') {
          const { data: summaryData, error: summaryError } = await supabase
            .from('summary_per_unit')
            .select('production_sum, efficiency_avg, uptime_avg, energy_sum')
            .eq('unit_id', unitId)
            .order('created_at', { ascending: false })
            .limit(1)
            .single()

          if (summaryData && !summaryError) {
            setChartData([])
            setMetrics({
              production: Number(summaryData.production_sum) || 0,
              efficiency: Math.min(100, Number(summaryData.efficiency_avg) || 0),
              uptime: Number(summaryData.uptime_avg) || 0,
              energy: Number(summaryData.energy_sum) || 0,
              temperature: 0,
              external_temperature: null,
              humidity: null,
            })
          } else {
            setChartData([])
            setMetrics({
              production: 0,
              efficiency: 0,
              uptime: 0,
              energy: 0,
              temperature: 0,
              external_temperature: null,
              humidity: null,
            })
          }

          const { data: anomalyData } = await supabase
            .from('anomalies')
            .select('description, anomaly_date')
            .eq('unit_id', unitId)
            .order('anomaly_date', { ascending: false })
            .limit(1)
            .maybeSingle()

          if (anomalyData && anomalyData.anomaly_date) {
            const anomalyDate = new Date(anomalyData.anomaly_date)
            const anomalyDateStr = anomalyDate.toISOString().split('T')[0]
            
            const previousDate = new Date(anomalyDate)
            previousDate.setDate(previousDate.getDate() - 1)
            const previousDateStr = previousDate.toISOString().split('T')[0]

            const [anomalyDayResult, previousDayResult] = await Promise.all([
              supabase
                .from('unit_daily_data')
                .select('production_liters, efficiency, uptime, energy_kwh, temperature')
                .eq('unit_id', unitId)
                .eq('date', anomalyDateStr)
                .maybeSingle(),
              supabase
                .from('unit_daily_data')
                .select('production_liters, efficiency, uptime, energy_kwh, temperature')
                .eq('unit_id', unitId)
                .eq('date', previousDateStr)
                .maybeSingle()
            ])

            setAnomalyData({
              description: anomalyData.description,
              anomalyDate: anomalyDateStr,
              anomalyDayData: anomalyDayResult.data ? {
                production_liters: Number(anomalyDayResult.data.production_liters) || 0,
                efficiency: Number(anomalyDayResult.data.efficiency) || 0,
                uptime: Number(anomalyDayResult.data.uptime) || 0,
                energy_kwh: Number(anomalyDayResult.data.energy_kwh) || 0,
                temperature: Number(anomalyDayResult.data.temperature) || 0,
              } : null,
              previousDayData: previousDayResult.data ? {
                production_liters: Number(previousDayResult.data.production_liters) || 0,
                efficiency: Number(previousDayResult.data.efficiency) || 0,
                uptime: Number(previousDayResult.data.uptime) || 0,
                energy_kwh: Number(previousDayResult.data.energy_kwh) || 0,
                temperature: Number(previousDayResult.data.temperature) || 0,
              } : null,
            })
          } else {
            setAnomalyData(null)
          }
        } else {
          const today = new Date()
          const days = dateRange === '7' ? 7 : 30
          const startDate = new Date(today)
          startDate.setDate(today.getDate() - (days - 1))
          
          const startDateStr = startDate.toISOString().split('T')[0]
          const endDateStr = today.toISOString().split('T')[0]

          const { data: dailyData, error: dailyError } = await supabase
            .from('unit_daily_data')
            .select('date, production_liters, efficiency, uptime, energy_kwh, temperature, external_temperature, humidity')
            .eq('unit_id', unitId)
            .gte('date', startDateStr)
            .lte('date', endDateStr)
            .order('date', { ascending: true })

          if (dailyError) handleSupabaseError(dailyError)

          if (dailyData && dailyData.length > 0) {
            const formattedChartData: ChartDataPoint[] = dailyData.map((item) => {
              const date = new Date(item.date)
              const day = date.getDate()
              const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
              const month = monthNames[date.getMonth()]
              
              let value = 0
              if (activeChartType === 'liters') {
                value = Number(item.production_liters) || 0
              } else if (activeChartType === 'temperature') {
                value = Number(item.temperature) || 0
              } else if (activeChartType === 'external_temperature') {
                value = item.external_temperature !== null && item.external_temperature !== undefined ? Number(item.external_temperature) : 0
              } else if (activeChartType === 'humidity') {
                value = item.humidity !== null && item.humidity !== undefined ? Number(item.humidity) : 0
              } else if (activeChartType === 'efficiency') {
                value = Math.min(100, Number(item.efficiency) || 0)
              }
              
              return {
                date: `${day} ${month}`,
                value: value,
              }
            })

            setChartData(formattedChartData)

            const productionSum = dailyData.reduce((sum, item) => sum + (Number(item.production_liters) || 0), 0)
            const energySum = dailyData.reduce((sum, item) => sum + (Number(item.energy_kwh) || 0), 0)
            const efficiencyAvg = Math.min(100, dailyData.reduce((sum, item) => sum + (Number(item.efficiency) || 0), 0) / dailyData.length)
            const uptimeAvg = dailyData.reduce((sum, item) => sum + (Number(item.uptime) || 0), 0) / dailyData.length
            const temperatureAvg = dailyData.reduce((sum, item) => sum + (Number(item.temperature) || 0), 0) / dailyData.length
            
            const externalTemperatureValues = dailyData
              .map(item => item.external_temperature)
              .filter(t => t !== null && t !== undefined)
              .map(t => Number(t))
            const externalTemperatureAvg = externalTemperatureValues.length > 0
              ? externalTemperatureValues.reduce((sum, t) => sum + t, 0) / externalTemperatureValues.length
              : null
            
            const humidityValues = dailyData
              .map(item => item.humidity)
              .filter(h => h !== null && h !== undefined)
              .map(h => Number(h))
            const humidityAvg = humidityValues.length > 0
              ? humidityValues.reduce((sum, h) => sum + h, 0) / humidityValues.length
              : null

            setMetrics({
              production: productionSum,
              efficiency: efficiencyAvg,
              uptime: uptimeAvg,
              energy: energySum,
              temperature: temperatureAvg,
              external_temperature: externalTemperatureAvg,
              humidity: humidityAvg,
            })
          } else {
            setChartData([])
            setMetrics({
              production: 0,
              efficiency: 0,
              uptime: 0,
              energy: 0,
              temperature: 0,
              external_temperature: null,
              humidity: null,
            })
          }

          const { data: anomalyData } = await supabase
            .from('anomalies')
            .select('description, anomaly_date')
            .eq('unit_id', unitId)
            .gte('anomaly_date', startDateStr)
            .lte('anomaly_date', endDateStr)
            .order('anomaly_date', { ascending: false })
            .limit(1)
            .maybeSingle()

          if (anomalyData && anomalyData.anomaly_date) {
            const anomalyDate = new Date(anomalyData.anomaly_date)
            const anomalyDateStr = anomalyDate.toISOString().split('T')[0]
            
            const previousDate = new Date(anomalyDate)
            previousDate.setDate(previousDate.getDate() - 1)
            const previousDateStr = previousDate.toISOString().split('T')[0]

            const [anomalyDayResult, previousDayResult] = await Promise.all([
              supabase
                .from('unit_daily_data')
                .select('production_liters, efficiency, uptime, energy_kwh, temperature')
                .eq('unit_id', unitId)
                .eq('date', anomalyDateStr)
                .maybeSingle(),
              supabase
                .from('unit_daily_data')
                .select('production_liters, efficiency, uptime, energy_kwh, temperature')
                .eq('unit_id', unitId)
                .eq('date', previousDateStr)
                .maybeSingle()
            ])

            setAnomalyData({
              description: anomalyData.description,
              anomalyDate: anomalyDateStr,
              anomalyDayData: anomalyDayResult.data ? {
                production_liters: Number(anomalyDayResult.data.production_liters) || 0,
                efficiency: Number(anomalyDayResult.data.efficiency) || 0,
                uptime: Number(anomalyDayResult.data.uptime) || 0,
                energy_kwh: Number(anomalyDayResult.data.energy_kwh) || 0,
                temperature: Number(anomalyDayResult.data.temperature) || 0,
              } : null,
              previousDayData: previousDayResult.data ? {
                production_liters: Number(previousDayResult.data.production_liters) || 0,
                efficiency: Number(previousDayResult.data.efficiency) || 0,
                uptime: Number(previousDayResult.data.uptime) || 0,
                energy_kwh: Number(previousDayResult.data.energy_kwh) || 0,
                temperature: Number(previousDayResult.data.temperature) || 0,
              } : null,
            })
          } else {
            setAnomalyData(null)
          }
        }
      } catch (error) {
        console.error('Error fetching performance data:', error)
      }
    }

    fetchUnitData()
  }, [unitId, dateRange, activeChartType, activeTab])

  const onSubmit = async (data: UnitFormData) => {
    try {
      const parseNumber = (val: string | undefined): number | null => {
        if (!val || val.trim() === '') return null
        const num = parseFloat(val.trim())
        return isNaN(num) ? null : num
      }

      const updateData: Partial<Unit> = {
        unit_name: data.unit_name.trim(),
        country: data.country?.trim() || null,
        region: data.region?.trim() || null,
        latitude: parseNumber(data.latitude),
        longitude: parseNumber(data.longitude),
        is_active: data.is_active,
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase
        .from('units')
        .update(updateData)
        .eq('id', unitId)

      if (error) handleSupabaseError(error)

      toast.success('Unit updated successfully!')
      
      if (unit) {
        setUnit({ ...unit, ...updateData } as Unit)
        setUnitData({
          id: unit.id,
          unit_name: updateData.unit_name || unit.unit_name,
          country: updateData.country ?? unit.country,
          region: updateData.region ?? unit.region,
          is_active: updateData.is_active ?? unit.is_active,
        })
      }
    } catch (error) {
      console.error('Error updating unit:', error)
      toast.error('Failed to update unit')
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const { error } = await supabase
        .from('units')
        .delete()
        .eq('id', unitId)

      if (error) handleSupabaseError(error)

      toast.success('Unit deleted successfully!')
      router.push('/admin/units')
    } catch (error) {
      console.error('Error deleting unit:', error)
      toast.error('Failed to delete unit')
      setIsDeleting(false)
    }
  }

  const hasNoData = !metrics || (
    Object.values({
      production: metrics.production,
      efficiency: metrics.efficiency,
      uptime: metrics.uptime,
      energy: metrics.energy,
      temperature: metrics.temperature,
      external_temperature: metrics.external_temperature ?? 0,
      humidity: metrics.humidity ?? 0
    }).every(value => !value || value === 0) &&
    (dateRange === 'full' || chartData.length === 0 || chartData.every(item => item.value === 0))
  )

  const getDateRangeLabel = () => {
    if (dateRange === '7') return '7 days'
    if (dateRange === '30') return '30 days'
    return 'full period'
  }

  if (loading || !unit) {
    return (
      <div className="flex items-center justify-center h-screen w-full">
        <Loader />
      </div>
    )
  }

  return (
    <>
      <div className="flex-1 bg-white overflow-y-auto">
        <PageContainer>
          <div className="flex flex-col items-start gap-8 w-full">
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => router.push('/admin/units')}
                  className="flex items-center justify-center w-8 h-8 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <ArrowBack sx={{ width: '24px', height: '24px', color: '#1F2937' }} />
                </button>
                <h1 className="font-poppins font-medium text-2xl leading-[125%] text-black">
                  {unit.unit_name}
                </h1>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-row gap-2 border-b border-[rgba(204,204,204,0.5)] w-full">
              <button
                onClick={() => setActiveTab('performance')}
                className={`px-6 py-3 font-roboto font-medium text-base border-b-2 transition-colors ${
                  activeTab === 'performance'
                    ? 'border-[#63BAFF] text-[#63BAFF]'
                    : 'border-transparent text-[#9CA3AF] hover:text-[#1F2937]'
                }`}
              >
                Unit Performance
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className={`px-6 py-3 font-roboto font-medium text-base border-b-2 transition-colors ${
                  activeTab === 'settings'
                    ? 'border-[#63BAFF] text-[#63BAFF]'
                    : 'border-transparent text-[#9CA3AF] hover:text-[#1F2937]'
                }`}
              >
                Unit Settings
              </button>
            </div>

            {/* Performance Tab */}
            {activeTab === 'performance' && (
              <div className="flex flex-col items-start gap-8 w-full">
                <div className="flex items-center justify-end w-full">
                  <CustomSelect
                    value={dateRange}
                    onChange={(value) => setDateRange(value as DateRange)}
                    options={[
                      { value: '30', label: '30 days' },
                      { value: '7', label: '7 days' },
                      { value: 'full', label: 'Full' },
                    ]}
                    width="160px"
                  />
                </div>

                {hasNoData ? (
                  <div className="w-full bg-white border border-[rgba(204,204,204,0.5)] rounded-[24px] p-12">
                    <div className="flex flex-col items-center justify-center gap-6 text-center">
                      <div className="flex items-center justify-center w-20 h-20 rounded-full bg-[#F3F4F6]">
                        <InboxOutlined sx={{ width: '40px', height: '40px', color: '#9CA3AF' }} />
                      </div>
                      <div className="flex flex-col items-center gap-3">
                        <h3 className="font-poppins font-medium text-xl leading-[125%] text-black">
                          No data available for selected period
                        </h3>
                        <p className="font-roboto font-normal text-sm leading-[166%] text-[#9CA3AF] max-w-md">
                          There are no data available for {unit?.unit_name || 'this unit'} in the selected date range ({getDateRangeLabel()}). 
                          Please try selecting a different period or wait for new data to appear.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {dateRange !== 'full' && (
                      <div className="bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] p-6 w-full">
                        <h2 className="font-poppins font-medium text-lg mb-4 text-black">
                          {activeChartType === 'liters' && 'Total Liters Produced'}
                          {activeChartType === 'temperature' && 'Internal Temperature'}
                          {activeChartType === 'external_temperature' && 'External Temperature'}
                          {activeChartType === 'humidity' && 'Humidity'}
                          {activeChartType === 'efficiency' && 'Efficiency'}
                        </h2>
                        <ResponsiveContainer width="100%" height={400}>
                          <LineChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E5E6E6" />
                            <XAxis 
                              dataKey="date" 
                              stroke="#9CA3AF"
                              style={{ fontSize: '12px', fontFamily: 'Roboto' }}
                            />
                            <YAxis 
                              stroke="#9CA3AF"
                              style={{ fontSize: '12px', fontFamily: 'Roboto' }}
                              label={{ 
                                value: activeChartType === 'liters' ? 'Liters' 
                                  : activeChartType === 'temperature' ? '°C' 
                                  : activeChartType === 'external_temperature' ? '°C'
                                  : activeChartType === 'humidity' ? '%'
                                  : activeChartType === 'energy' ? 'kWh'
                                  : activeChartType === 'efficiency' ? '%'
                                  : '', 
                                angle: -90, 
                                position: 'insideLeft', 
                                style: { fontSize: '12px', fontFamily: 'Roboto' } 
                              }}
                            />
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: '#FFFFFF', 
                                border: '1px solid rgba(204,204,204,0.5)',
                                borderRadius: '8px',
                                fontSize: '12px',
                                fontFamily: 'Roboto'
                              }}
                              formatter={(value: number | undefined) => {
                                if (value === undefined || value === null) return '-'
                                if (activeChartType === 'liters') {
                                  return `${value.toLocaleString()}L`
                                } else if (activeChartType === 'temperature') {
                                  return `${Math.round(value)}°C`
                                } else if (activeChartType === 'external_temperature') {
                                  return `${Math.round(value)}°C`
                                } else if (activeChartType === 'humidity') {
                                  return `${value.toFixed(1)}%`
                                } else if (activeChartType === 'efficiency') {
                                  return `${value.toFixed(1)}%`
                                }
                                return value
                              }}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="value" 
                              stroke="#63BAFF" 
                              strokeWidth={2}
                              dot={{ fill: '#63BAFF', r: 4 }}
                              activeDot={{ r: 6 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    )}

                    <div className="flex flex-row gap-4 w-full">
                      <div className="flex flex-row gap-4 flex-1">
                        <div 
                          onClick={() => setActiveChartType('liters')}
                          className={`bg-white border rounded-[12px] p-4 cursor-pointer transition-all flex-1 ${
                            activeChartType === 'liters' 
                              ? 'border-[#63BAFF] border-2 bg-[#63BAFF]/5' 
                              : 'border-[rgba(204,204,204,0.5)] hover:border-[#63BAFF]/50'
                          }`}
                        >
                          <p className="font-poppins font-normal text-sm text-[#9CA3AF] mb-2">Litres</p>
                          <p className="font-poppins font-bold text-2xl text-black">
                            {metrics ? `${metrics.production.toLocaleString()}L` : '-'}
                          </p>
                        </div>
                        <div 
                          onClick={() => setActiveChartType('temperature')}
                          className={`bg-white border rounded-[12px] p-4 cursor-pointer transition-all flex-1 ${
                            activeChartType === 'temperature' 
                              ? 'border-[#63BAFF] border-2 bg-[#63BAFF]/5' 
                              : 'border-[rgba(204,204,204,0.5)] hover:border-[#63BAFF]/50'
                          }`}
                        >
                          <p className="font-poppins font-normal text-sm text-[#9CA3AF] mb-2">Internal Temperature</p>
                          <p className="font-poppins font-bold text-2xl text-black">
                            {metrics ? `${Math.round(metrics.temperature)}°C` : '-'}
                          </p>
                        </div>
                        <div 
                          onClick={() => setActiveChartType('external_temperature')}
                          className={`bg-white border rounded-[12px] p-4 cursor-pointer transition-all flex-1 ${
                            activeChartType === 'external_temperature' 
                              ? 'border-[#63BAFF] border-2 bg-[#63BAFF]/5' 
                              : 'border-[rgba(204,204,204,0.5)] hover:border-[#63BAFF]/50'
                          }`}
                        >
                          <p className="font-poppins font-normal text-sm text-[#9CA3AF] mb-2">External Temperature</p>
                          <p className="font-poppins font-bold text-2xl text-black">
                            {metrics && metrics.external_temperature !== null && metrics.external_temperature !== undefined ? `${Math.round(metrics.external_temperature)}°C` : '-'}
                          </p>
                        </div>
                        <div 
                          onClick={() => setActiveChartType('humidity')}
                          className={`bg-white border rounded-[12px] p-4 cursor-pointer transition-all flex-1 ${
                            activeChartType === 'humidity' 
                              ? 'border-[#63BAFF] border-2 bg-[#63BAFF]/5' 
                              : 'border-[rgba(204,204,204,0.5)] hover:border-[#63BAFF]/50'
                          }`}
                        >
                          <p className="font-poppins font-normal text-sm text-[#9CA3AF] mb-2">Humidity</p>
                          <p className="font-poppins font-bold text-2xl text-black">
                            {metrics && metrics.humidity !== null && metrics.humidity !== undefined ? `${metrics.humidity.toFixed(1)}%` : '-'}
                          </p>
                        </div>
                        <div 
                          onClick={() => setActiveChartType('efficiency')}
                          className={`bg-white border rounded-[12px] p-4 cursor-pointer transition-all flex-1 ${
                            activeChartType === 'efficiency' 
                              ? 'border-[#63BAFF] border-2 bg-[#63BAFF]/5' 
                              : 'border-[rgba(204,204,204,0.5)] hover:border-[#63BAFF]/50'
                          }`}
                        >
                          <p className="font-poppins font-normal text-sm text-[#9CA3AF] mb-2">Efficiency</p>
                          <p className="font-poppins font-bold text-2xl text-black">
                            {metrics ? `${metrics.efficiency.toFixed(1)}%` : '-'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {anomalyData && (
                      <div className="bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] p-6 w-full">
                        <div className="bg-[#FF5861] rounded-[8px] px-4 py-2 mb-4 inline-block">
                          <span className="font-poppins font-normal text-sm text-white">Recent anomaly alerts</span>
                        </div>
                        <div className="flex flex-col gap-6">
                          <div>
                            <p className="font-poppins font-normal text-sm text-black leading-relaxed mb-2">
                              {anomalyData.description}
                            </p>
                            <p className="font-poppins font-normal text-xs text-[#9CA3AF]">
                              Anomaly detected on: {new Date(anomalyData.anomalyDate).toLocaleDateString('en-US', { 
                                year: 'numeric', 
                                month: 'long', 
                                day: 'numeric' 
                              })}
                            </p>
                          </div>
                          
                          {(anomalyData.anomalyDayData || anomalyData.previousDayData) && (
                            <div className="border-t border-[rgba(204,204,204,0.5)] pt-6">
                              <h3 className="font-poppins font-medium text-sm text-black mb-4">Data Comparison</h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="bg-[#F9FAFB] rounded-[8px] p-4">
                                  <p className="font-poppins font-medium text-xs text-[#9CA3AF] mb-3">
                                    Previous Day ({anomalyData.previousDayData ? new Date(new Date(anomalyData.anomalyDate).getTime() - 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'N/A'})
                                  </p>
                                  {anomalyData.previousDayData ? (
                                    <div className="flex flex-col gap-2">
                                      <div className="flex justify-between">
                                        <span className="font-poppins font-normal text-xs text-[#9CA3AF]">Production:</span>
                                        <span className="font-poppins font-medium text-xs text-black">{anomalyData.previousDayData.production_liters.toLocaleString()}L</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="font-poppins font-normal text-xs text-[#9CA3AF]">Efficiency:</span>
                                        <span className="font-poppins font-medium text-xs text-black">{anomalyData.previousDayData.efficiency.toFixed(1)}%</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="font-poppins font-normal text-xs text-[#9CA3AF]">Uptime:</span>
                                        <span className="font-poppins font-medium text-xs text-black">{anomalyData.previousDayData.uptime.toFixed(1)}%</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="font-poppins font-normal text-xs text-[#9CA3AF]">Energy:</span>
                                        <span className="font-poppins font-medium text-xs text-black">{anomalyData.previousDayData.energy_kwh.toFixed(1)}kWh</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="font-poppins font-normal text-xs text-[#9CA3AF]">Internal Temperature:</span>
                                        <span className="font-poppins font-medium text-xs text-black">{Math.round(anomalyData.previousDayData.temperature)}°C</span>
                                      </div>
                                    </div>
                                  ) : (
                                    <p className="font-poppins font-normal text-xs text-[#9CA3AF]">No data available</p>
                                  )}
                                </div>
                                
                                <div className="bg-[#FEF2F2] rounded-[8px] p-4 border border-[#FF5861]">
                                  <p className="font-poppins font-medium text-xs text-[#FF5861] mb-3">
                                    Anomaly Day ({new Date(anomalyData.anomalyDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})
                                  </p>
                                  {anomalyData.anomalyDayData ? (
                                    <div className="flex flex-col gap-2">
                                      <div className="flex justify-between">
                                        <span className="font-poppins font-normal text-xs text-[#9CA3AF]">Production:</span>
                                        <span className="font-poppins font-medium text-xs text-black">{anomalyData.anomalyDayData.production_liters.toLocaleString()}L</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="font-poppins font-normal text-xs text-[#9CA3AF]">Efficiency:</span>
                                        <span className="font-poppins font-medium text-xs text-black">{anomalyData.anomalyDayData.efficiency.toFixed(1)}%</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="font-poppins font-normal text-xs text-[#9CA3AF]">Uptime:</span>
                                        <span className="font-poppins font-medium text-xs text-black">{anomalyData.anomalyDayData.uptime.toFixed(1)}%</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="font-poppins font-normal text-xs text-[#9CA3AF]">Energy:</span>
                                        <span className="font-poppins font-medium text-xs text-black">{anomalyData.anomalyDayData.energy_kwh.toFixed(1)}kWh</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="font-poppins font-normal text-xs text-[#9CA3AF]">Temperature:</span>
                                        <span className="font-poppins font-medium text-xs text-black">{Math.round(anomalyData.anomalyDayData.temperature)}°C</span>
                                      </div>
                                    </div>
                                  ) : (
                                    <p className="font-poppins font-normal text-xs text-[#9CA3AF]">No data available</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === 'settings' && (
              <div className="flex flex-col items-start gap-8 w-full">
                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-8 w-full">
                  <div className="bg-white border border-[rgba(204,204,204,0.5)] rounded-[24px] p-8 w-full">
                    <div className="flex flex-col gap-6">
                      <div className="flex flex-col gap-2">
                        <label className="font-poppins font-medium text-sm leading-[125%] text-black">
                          Unit Name *
                        </label>
                        <input
                          type="text"
                          {...register('unit_name')}
                          className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-black focus:outline-none focus:border-[#63BAFF]"
                          placeholder="Enter unit name"
                        />
                        {errors.unit_name && (
                          <span className="text-red-500 text-sm">{errors.unit_name.message}</span>
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        <label className="font-poppins font-medium text-sm leading-[125%] text-black">
                          Country
                        </label>
                        <input
                          type="text"
                          {...register('country')}
                          className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-black focus:outline-none focus:border-[#63BAFF]"
                          placeholder="Enter country"
                        />
                      </div>

                      <div className="flex flex-col gap-2">
                        <label className="font-poppins font-medium text-sm leading-[125%] text-black">
                          Region
                        </label>
                        <input
                          type="text"
                          {...register('region')}
                          className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-black focus:outline-none focus:border-[#63BAFF]"
                          placeholder="Enter region"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div className="flex flex-col gap-2">
                          <label className="font-poppins font-medium text-sm leading-[125%] text-black">
                            Latitude
                          </label>
                          <input
                            type="number"
                            step="any"
                            {...register('latitude')}
                            className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-black focus:outline-none focus:border-[#63BAFF]"
                            placeholder="Enter latitude"
                          />
                        </div>

                        <div className="flex flex-col gap-2">
                          <label className="font-poppins font-medium text-sm leading-[125%] text-black">
                            Longitude
                          </label>
                          <input
                            type="number"
                            step="any"
                            {...register('longitude')}
                            className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-black focus:outline-none focus:border-[#63BAFF]"
                            placeholder="Enter longitude"
                          />
                        </div>
                      </div>

                      <div className="flex flex-row items-center gap-4 pt-2">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            {...register('is_active')}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#63BAFF]/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#63BAFF]"></div>
                          <span className="ml-3 font-poppins font-medium text-sm leading-[125%] text-black">
                            Active
                          </span>
                        </label>
                      </div>

                      <div className="flex flex-col gap-2 pt-2">
                        <div className="font-poppins font-normal text-xs leading-[125%] text-[#9CA3AF]">
                          Created: {new Date(unit.created_at).toLocaleString()}
                        </div>
                        {unit.updated_at && (
                          <div className="font-poppins font-normal text-xs leading-[125%] text-[#9CA3AF]">
                            Last updated: {new Date(unit.updated_at).toLocaleString()}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-row items-center justify-between w-full">
                    <button
                      type="button"
                      onClick={() => setIsDeleteModalOpen(true)}
                      disabled={isSubmitting || isDeleting}
                      className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-red-500 rounded-[120px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:bg-red-600 transition-colors"
                    >
                      <span className="font-roboto font-bold text-sm leading-[26px] tracking-[0.46px] text-white">
                        Delete Unit
                      </span>
                    </button>
                    <div className="flex flex-row items-center gap-6">
                      <button
                        type="button"
                        onClick={() => router.push('/admin/units')}
                        className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-white border border-black rounded-[120px] cursor-pointer"
                      >
                        <span className="font-roboto font-medium text-sm leading-[26px] tracking-[0.46px] text-black">
                          Cancel
                        </span>
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-[#63BAFF] rounded-[120px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <span className="font-roboto font-bold text-sm leading-[26px] tracking-[0.46px] text-white">
                          {isSubmitting ? 'Saving...' : 'Save Changes'}
                        </span>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>
        </PageContainer>
      </div>

      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center py-4">
          <div 
            className="absolute inset-0 bg-black bg-opacity-50"
            onClick={() => !isDeleting && setIsDeleteModalOpen(false)}
          />
          <div className="relative flex flex-col items-center justify-center px-8 py-6 gap-6 w-[500px] bg-white rounded-[24px] shadow-[0px_1px_18px_rgba(0,0,0,0.12),0px_6px_10px_rgba(0,0,0,0.14),0px_3px_5px_-1px_rgba(0,0,0,0.2)] max-h-[90vh] overflow-y-auto">
            <div className="flex flex-col items-center gap-6 w-full">
              <h2 className="font-roboto font-bold text-[24px] leading-[100%] text-black w-full text-center">
                Delete Unit?
              </h2>
              
              <p className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937] w-full text-center">
                Are you sure you want to delete <strong>{unit?.unit_name}</strong>? This action cannot be undone.
              </p>

              <div className="flex flex-row items-center justify-center gap-6 w-full pt-4">
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  disabled={isDeleting}
                  className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-white border border-black rounded-[120px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="font-roboto font-medium text-sm leading-[26px] tracking-[0.46px] text-black">
                    Cancel
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-red-500 rounded-[120px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:bg-red-600 transition-colors"
                >
                  <span className="font-roboto font-bold text-sm leading-[26px] tracking-[0.46px] text-white">
                    {isDeleting ? 'Deleting...' : 'Delete Unit'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
