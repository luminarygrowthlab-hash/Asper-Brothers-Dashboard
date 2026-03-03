'use client'

import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts'
import { Download, InboxOutlined } from '@mui/icons-material'
import { supabase } from '@/lib/supabase'
import { APIError } from '@/lib/api-error'
import { handleSupabaseError } from '@/lib/supabase-error'
import { CustomSelect } from '@/components/CustomSelect'
import { ExportModal } from '@/components/ExportModal'
import { exportToCSV, exportToPDF } from '@/lib/export-utils'
import { Loader } from '@/components/Loader'

interface ImpactKPI {
  litresProduced: number
  householdsServed: number | null
  humidity: number | null
}

interface ChartData {
  region: string
  production: number
}

type DateRange = '7' | '30'

export const ImpactContent = () => {
  const [kpiData, setKpiData] = useState<ImpactKPI | null>(null)
  const [chartData, setChartData] = useState<ChartData[]>([])
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState<DateRange>('7')
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const today = new Date()
        const startDate = new Date(today)
        const days = dateRange === '7' ? 7 : 30
        startDate.setDate(today.getDate() - (days - 1))
        const startDateStr = startDate.toISOString().split('T')[0]
        const endDateStr = today.toISOString().split('T')[0]

        const { data: allUnitsData, error: unitsError } = await supabase
          .from('units')
          .select('id, country, region')

        if (unitsError) handleSupabaseError(unitsError)

        const { data: dailyData, error: dailyError } = await supabase
          .from('unit_daily_data')
          .select('production_liters, unit_id, date, humidity')
          .gte('date', startDateStr)
          .lte('date', endDateStr)

        if (dailyError) handleSupabaseError(dailyError)

        const unitsMap = allUnitsData ? new Map(allUnitsData.map((u) => [u.id, { country: u.country, region: u.region }])) : new Map()
        
        let totalProduction = 0
        const regionMap = new Map<string, number>()
        const humidityValues: number[] = []
        
        if (dailyData && dailyData.length > 0) {
          dailyData.forEach((item) => {
            const unitInfo = unitsMap.get(item.unit_id)
            if (!unitInfo) {
              return
            }
            
            const production = Number(item.production_liters) || 0
            totalProduction += production
            
            if (item.humidity !== null && item.humidity !== undefined) {
              const humidity = Number(item.humidity)
              if (!isNaN(humidity)) {
                humidityValues.push(humidity)
              }
            }
            
            let region = 'Other'
            const country = unitInfo.country
            const regionField = unitInfo.region
            
            if (country) {
              const countryLower = country.toLowerCase()
              if (countryLower.includes('cyprus')) {
                region = 'Cyprus'
              } else if (countryLower.includes('antigua')) {
                region = 'Antigua'
              } else if (countryLower.includes('south africa')) {
                region = 'South Africa'
              } else if (countryLower.includes('poland') || countryLower.includes('polska')) {
                region = 'Poland'
              }
            }
            
            regionMap.set(region, (regionMap.get(region) || 0) + production)
          })
        }

        const chartDataArray: ChartData[] = Array.from(regionMap.entries())
          .map(([region, production]) => ({
            region,
            production: Math.round(production),
          }))
          .sort((a, b) => b.production - a.production)

        const HOUSEHOLD_LITRES_PER_DAY = 100
        const DAYS = days

        const householdsServed = Math.round(totalProduction / (HOUSEHOLD_LITRES_PER_DAY * DAYS))
        
        const avgHumidity = humidityValues.length > 0
          ? humidityValues.reduce((sum, h) => sum + h, 0) / humidityValues.length
          : null

        setKpiData({
          litresProduced: totalProduction,
          householdsServed,
          humidity: avgHumidity,
        })

        setChartData(chartDataArray)
      } catch (error) {
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [dateRange])

  const formatLitres = (litres: number) => {
    if (litres >= 1000) {
      return `${(litres / 1000).toFixed(1)}kL`
    }
    return `${Math.round(litres)}L`
  }

  const formatHumidity = (humidity: number) => {
    return `${humidity.toFixed(1)}%`
  }

  const hasNoData = !kpiData || (kpiData.litresProduced === 0 && (chartData.length === 0 || chartData.every(item => item.production === 0)))

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader />
      </div>
    )
  }

  return (
    <div className="flex flex-col items-start gap-8 w-full">
      <div className="flex flex-row justify-center items-center gap-8 w-full h-[62px]">
        <div className="flex flex-row justify-between items-center px-6 py-4 gap-[10px] w-full h-[62px] border border-[rgba(204,204,204,0.5)] rounded-[120px] flex-grow">
          <h1 className="font-poppins font-medium text-[24px] leading-[125%] text-black">
            Impact
          </h1>
          <CustomSelect
            value={dateRange}
            onChange={(value) => setDateRange(value as DateRange)}
            options={[
              { value: '7', label: '7 days' },
              { value: '30', label: '30 days' },
            ]}
            width="160px"
          />
        </div>
        <button 
          onClick={() => setIsExportModalOpen(true)}
          className="flex flex-row justify-center items-center px-4 gap-2 w-12 h-12 min-h-[48px] bg-[#63BAFF] rounded-xl flex-shrink-0 cursor-pointer"
        >
          <Download sx={{ width: '24px', height: '24px', color: '#FFFFFF' }} />
        </button>
      </div>

      {!hasNoData && (
        <div className="flex flex-row items-start gap-8 w-full">
          <div className="relative flex-1 h-[200px] rounded-[24px]">
            <div className="absolute w-full h-[200px] bg-white border border-[rgba(204,204,204,0.5)] rounded-[24px]">
              <div className="absolute left-8 top-[calc(50%-54px)] flex flex-col items-start gap-[10px]">
                <div className="font-poppins font-medium text-sm leading-[125%] text-[#9CA3AF]">
                  Litres Produced
                </div>
                <div className="font-poppins font-bold text-[64px] leading-[125%] text-[rgba(0,0,0,0.86)]">
                  {kpiData ? formatLitres(kpiData.litresProduced) : '0L'}
                </div>
              </div>
            </div>
          </div>

          <div className="relative flex-1 h-[200px] rounded-[24px]">
            <div className="absolute w-full h-[200px] bg-white border border-[rgba(204,204,204,0.5)] rounded-[24px]">
              <div className="absolute left-8 top-[calc(50%-54px)] flex flex-col items-start gap-[10px]">
                <div className="font-poppins font-medium text-sm leading-[125%] text-[#9CA3AF]">
                  Humidity
                </div>
                <div className="font-poppins font-bold text-[64px] leading-[125%] text-[rgba(0,0,0,0.86)]">
                  {kpiData?.humidity !== null && kpiData?.humidity !== undefined ? formatHumidity(kpiData.humidity) : '?'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="w-full h-[352px] border border-[rgba(204,204,204,0.5)] rounded-[24px] relative bg-white">
        {hasNoData ? (
          <div className="flex flex-col items-center justify-center h-full gap-4 px-8">
            <div className="flex items-center justify-center w-20 h-20 rounded-full bg-[#F3F4F6]">
              <InboxOutlined sx={{ width: '40px', height: '40px', color: '#9CA3AF' }} />
            </div>
            <div className="flex flex-col items-center gap-2 text-center">
              <h3 className="font-poppins font-medium text-lg leading-[125%] text-black">
                No data available for selected period
              </h3>
              <p className="font-roboto font-normal text-sm leading-[166%] text-[#9CA3AF] max-w-md">
                There are no data available for the selected date range ({dateRange === '7' ? '7 days' : '30 days'}). 
                Please try selecting a different period or wait for new data to appear.
              </p>
            </div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 48, right: 48, bottom: 49, left: 21 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 0, 0, 0.87)" opacity={0.1} />
              <XAxis
                dataKey="region"
                tick={{ fill: 'rgba(0, 0, 0, 0.87)', fontSize: 12, fontFamily: 'Roboto' }}
                axisLine={{ stroke: 'rgba(0, 0, 0, 0.87)' }}
                tickLine={{ stroke: 'rgba(0, 0, 0, 0.87)' }}
              />
              <YAxis
                yAxisId="left"
                orientation="left"
                tick={{ fill: 'rgba(0, 0, 0, 0.87)', fontSize: 12, fontFamily: 'Roboto' }}
                axisLine={{ stroke: 'rgba(0, 0, 0, 0.87)' }}
                tickLine={{ stroke: 'rgba(0, 0, 0, 0.87)' }}
                domain={[0, 'dataMax']}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fill: 'rgba(0, 0, 0, 0.87)', fontSize: 12, fontFamily: 'Roboto' }}
                axisLine={{ stroke: 'rgba(0, 0, 0, 0.87)' }}
                tickLine={{ stroke: 'rgba(0, 0, 0, 0.87)' }}
                domain={[0, 'dataMax']}
              />
              <Bar dataKey="production" fill="#83EBF7" radius={[0, 0, 0, 0]} yAxisId="left" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onGenerate={(format) => {
          if (!kpiData) return
          
          if (format === 'CSV') {
            exportToCSV({
              kpiData,
              chartData,
              dateRange,
            })
          } else if (format === 'PDF') {
            exportToPDF({
              kpiData,
              chartData,
              dateRange,
            })
          }
          
          setIsExportModalOpen(false)
        }}
      />
    </div>
  )
}

