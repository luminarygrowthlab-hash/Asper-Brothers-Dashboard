'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { DashboardKPICard } from '../DashboardKPICard'
import { DashboardTable } from '../DashboardTable'
import { APIError } from '@/lib/api-error'
import { handleSupabaseError } from '@/lib/supabase-error'
import { Loader } from '@/components/Loader'

interface UnitData {
  unitId: string
  unitName: string
  location: string
  production: number
  uptime: number
  efficiency: number | null
  status: 'Active' | 'Inactive'
}

interface GlobalSummary {
  totalProduction: number
  averageUptime: number
  totalEnergy: number
}

export const DashboardContent = () => {
  const [kpiData, setKpiData] = useState<GlobalSummary | null>(null)
  const [tableData, setTableData] = useState<UnitData[]>([])
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<string>('')

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: globalData, error: globalError } = await supabase
          .from('summary_global')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(1)
          .single()

        if (globalError) handleSupabaseError(globalError)

        if (globalData) {
          setKpiData({
            totalProduction: globalData.total_production || 0,
            averageUptime: globalData.average_uptime || 0,
            totalEnergy: globalData.total_energy || 0,
          })
          
          const daysAgo = Math.floor(
            (new Date().getTime() - new Date(globalData.created_at).getTime()) / (1000 * 60 * 60 * 24)
          )
          setLastUpdated(daysAgo === 0 ? 'today' : `${daysAgo} ${daysAgo === 1 ? 'day' : 'days'} ago`)
        }

        const { data: summaryData, error: summaryError } = await supabase
          .from('summary_per_unit')
          .select('unit_id, production_sum, uptime_avg, efficiency_avg')
          .order('created_at', { ascending: false })

        if (summaryError) handleSupabaseError(summaryError)

        if (summaryData && summaryData.length > 0) {
          const unitIds = summaryData.map((item) => item.unit_id)
          
          const { data: unitsData, error: unitsError } = await supabase
            .from('units')
            .select('id, unit_name, region, country, is_active')
            .in('id', unitIds)

          if (unitsError) handleSupabaseError(unitsError)

          if (unitsData) {
            const unitsMap = new Map(unitsData.map((unit) => [unit.id, unit]))
            
            const formattedData: UnitData[] = summaryData
              .map((summary) => {
                const unit = unitsMap.get(summary.unit_id)
                const status: 'Active' | 'Inactive' = unit?.is_active === true ? 'Active' : 'Inactive'
                return {
                  unitId: summary.unit_id,
                  unitName: unit?.unit_name || '',
                  location: unit?.region || unit?.country || '',
                  production: Number(summary.production_sum) || 0,
                  uptime: Number(summary.uptime_avg) || 0,
                  efficiency: summary.efficiency_avg ? Number(summary.efficiency_avg) : null,
                  status,
                }
              })
              .filter((item) => item.unitName !== '')
            
            setTableData(formattedData)
          }
        }
      } catch (error) {
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader />
      </div>
    )
  }

  const formatProduction = (liters: number) => {
    if (liters >= 1000) {
      return `${(liters / 1000).toFixed(1)}kL`
    }
    return `${liters}L`
  }

  const formatEnergy = (kwh: number) => {
    return `${kwh.toLocaleString()}kWh`
  }

  return (
    <div className="flex flex-col items-start gap-8 w-full">
      <div className="flex flex-row justify-center items-center px-6 py-4 gap-[10px] w-full border border-[rgba(204,204,204,0.5)] rounded-[120px]">
        <h1 className="font-poppins font-medium text-[24px] leading-[125%] text-black flex-grow">
          Dashboard
        </h1>
        {lastUpdated && (
          <p className="font-poppins font-normal text-base leading-[125%] text-[#9CA3AF]">
            Data last updated {lastUpdated}.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2 w-full">
        <h2 className="font-poppins font-semibold text-[20px] leading-[125%] text-black">
          All Units Summary
        </h2>
        <p className="font-poppins font-normal text-[14px] leading-[125%] text-[#6B7280]">
          Complete aggregated data from all units since the beginning of data uploads
        </p>
      </div>

      <div className="flex flex-col md:flex-row items-start gap-4 md:gap-8 w-full">
        <div className="flex-1 w-full md:w-auto">
          <DashboardKPICard
            title="Total water produced"
            value={kpiData ? formatProduction(kpiData.totalProduction) : '0L'}
          />
        </div>
        <div className="flex-1 w-full md:w-auto">
          <DashboardKPICard
            title="Average Uptime"
            value={kpiData ? `${kpiData.averageUptime.toFixed(0)}%` : '0%'}
          />
        </div>
        <div className="flex-1 w-full md:w-auto">
          <DashboardKPICard
            title="Energy Used"
            value={kpiData ? formatEnergy(kpiData.totalEnergy) : '0kWh'}
          />
        </div>
      </div>

      <div className="flex flex-col gap-4 w-full">
        <DashboardTable data={tableData} />
      </div>
    </div>
  )
}

