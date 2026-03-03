'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { checkIsAdmin } from '@/lib/checkAdmin'
import { Sidebar } from '@/components/Sidebar'
import { SidebarType } from '@/components/Sidebar'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { ArrowBack } from '@mui/icons-material'
import { invariant, invariantNotFound } from '@/lib/invariant'
import { APIError } from '@/lib/api-error'
import { handleSupabaseError } from '@/lib/supabase-error'
import { PageContainer } from '@/components/PageContainer'
import { CustomSelect } from '@/components/CustomSelect'
import { Loader } from '@/components/Loader'
import { InboxOutlined } from '@mui/icons-material'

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

type DateRange = 'full' | '7' | '30'
type ChartType = 'liters' | 'temperature' | 'external_temperature' | 'humidity' | 'energy' | 'efficiency'

export default function UnitDetailsPage() {
  const router = useRouter()
  const params = useParams()
  const unitId = params.id as string
  
  const [userType, setUserType] = useState<SidebarType>('user')
  const [loading, setLoading] = useState(true)
  const [unit, setUnit] = useState<UnitData | null>(null)
  const [chartData, setChartData] = useState<ChartDataPoint[]>([])
  const [metrics, setMetrics] = useState<UnitMetrics | null>(null)
  const [dateRange, setDateRange] = useState<DateRange>('30')
  const [anomalyData, setAnomalyData] = useState<AnomalyData | null>(null)
  const [activeChartType, setActiveChartType] = useState<ChartType>('liters')

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        router.push('/')
        return
      }

      const user = session.user
      const isAdmin = await checkIsAdmin(user.id)
      
      setUserType(isAdmin ? 'admin' : 'user')
    }

    checkUser()
  }, [router])

  useEffect(() => {
    const fetchUnitData = async () => {
      try {
        invariant(unitId !== null && unitId !== undefined, 'Unit ID is required')

        const { data: unitData, error: unitError } = await supabase
          .from('units')
          .select('id, unit_name, country, region, is_active')
          .eq('id', unitId)
          .single()

        if (unitError) handleSupabaseError(unitError)

        if (unitData) {
          setUnit(unitData)
        }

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
      } finally {
        setLoading(false)
      }
    }

    if (unitId) {
      fetchUnitData()
    }
  }, [unitId, dateRange, activeChartType])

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

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <Sidebar type={userType} />
      <div className="flex-1 bg-white overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader />
          </div>
        ) : (
          <PageContainer>
            <div className="flex flex-col items-start gap-8 w-full">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.back()}
                className="flex items-center justify-center w-8 h-8 hover:bg-gray-100 rounded-full transition-colors"
              >
                <ArrowBack sx={{ width: '24px', height: '24px', color: '#1F2937' }} />
              </button>
              <h1 className="font-poppins font-medium text-2xl leading-[125%] text-black">
                {unit?.unit_name || 'Unit Details'}
              </h1>
            </div>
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
          </PageContainer>
        )}
      </div>
    </div>
  )
}

