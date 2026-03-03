'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { Map, Marker, Popup } from 'react-map-gl/mapbox'
import 'mapbox-gl/dist/mapbox-gl.css'
import { supabase } from '@/lib/supabase'
import { invariant } from '@/lib/invariant'
import { APIError } from '@/lib/api-error'
import { handleSupabaseError } from '@/lib/supabase-error'
import { CustomSelect } from '@/components/CustomSelect'
import { Loader } from '@/components/Loader'

interface Unit {
  id: string
  unit_name: string
  country: string | null
  region: string | null
  latitude: number
  longitude: number
  is_active: boolean
  efficiency: number | null
  latest_production: number | null
  humidity: number | null
  temperature: number | null
}


interface ViewState {
  longitude: number
  latitude: number
  zoom: number
}

type RegionFilter = 'all' | 'europe' | 'africa' | 'north-america' | 'cyprus' | 'south-africa' | 'antigua'

interface MapViewProps {
  isAdmin?: boolean
}

export const MapView = ({ isAdmin = false }: MapViewProps = {}) => {
  const [units, setUnits] = useState<Unit[]>([])
  const [allUnits, setAllUnits] = useState<Unit[]>([])
  const [hoveredUnit, setHoveredUnit] = useState<string | null>(null)
  const [unitModalData, setUnitModalData] = useState<Record<string, { production: number | null; humidity: number | null; temperature: number | null }>>({})
  const fetchedUnitsRef = useRef<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all')
  const [viewState, setViewState] = useState<ViewState>({
    longitude: 20,
    latitude: 15,
    zoom: 2,
  })

  const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN

  const isValidCoordinates = (lat: number | null, lng: number | null): boolean => {
    if (lat === null || lng === null) return false
    const latitude = Number(lat)
    const longitude = Number(lng)
    return !isNaN(latitude) && !isNaN(longitude) && 
           isFinite(latitude) && isFinite(longitude) &&
           latitude >= -90 && latitude <= 90 &&
           longitude >= -180 && longitude <= 180
  }

  const getRegionForCountry = useCallback((country: string | null): string => {
    if (!country) return 'unknown'
    const countryLower = country.toLowerCase()
    if (countryLower.includes('cyprus')) return 'europe'
    if (countryLower.includes('south africa')) return 'africa'
    if (countryLower.includes('antigua')) return 'north-america'
    return 'unknown'
  }, [])

  const applyRegionFilter = useCallback((unitsToFilter: Unit[], filter: RegionFilter) => {
    let filtered: Unit[] = []
    
    switch (filter) {
      case 'all':
        filtered = unitsToFilter
        break
      case 'europe':
        filtered = unitsToFilter.filter(u => getRegionForCountry(u.country) === 'europe')
        break
      case 'africa':
        filtered = unitsToFilter.filter(u => getRegionForCountry(u.country) === 'africa')
        break
      case 'north-america':
        filtered = unitsToFilter.filter(u => getRegionForCountry(u.country) === 'north-america')
        break
      case 'cyprus':
        filtered = unitsToFilter.filter(u => u.country?.toLowerCase().includes('cyprus'))
        break
      case 'south-africa':
        filtered = unitsToFilter.filter(u => u.country?.toLowerCase().includes('south africa'))
        break
      case 'antigua':
        filtered = unitsToFilter.filter(u => u.country?.toLowerCase().includes('antigua'))
        break
      default:
        filtered = unitsToFilter
    }

    setUnits(filtered)

    if (filtered.length > 0) {
      const avgLat = filtered.reduce((sum, u) => sum + u.latitude, 0) / filtered.length
      const avgLng = filtered.reduce((sum, u) => sum + u.longitude, 0) / filtered.length
      
      let zoom = 2.5
      if (filter !== 'all') {
        zoom = filter === 'cyprus' || filter === 'south-africa' || filter === 'antigua' ? 6 : 4
      }
      
      setViewState({
        longitude: avgLng,
        latitude: avgLat,
        zoom,
      })
    }
  }, [getRegionForCountry])

  useEffect(() => {
    if (allUnits.length > 0) {
      applyRegionFilter(allUnits, regionFilter)
    }
  }, [regionFilter, allUnits, applyRegionFilter])

  useEffect(() => {
    const fetchUnits = async () => {
      try {
        const { data: unitsData, error: unitsError } = await supabase
          .from('units')
          .select('id, unit_name, country, region, latitude, longitude, is_active')

        if (unitsError) handleSupabaseError(unitsError)

        if (unitsData && unitsData.length > 0) {
          const unitIds = unitsData.map((u) => u.id)

          const { data: summaryData, error: summaryError } = await supabase
            .from('summary_per_unit')
            .select('unit_id, efficiency_avg, production_sum')
            .in('unit_id', unitIds)
            .order('created_at', { ascending: false })

          const summaryMap: Record<string, { efficiency: number | null; production: number | null }> = {}
          
          if (summaryData && !summaryError) {
            summaryData.forEach((s) => {
              if (!summaryMap[s.unit_id]) {
                summaryMap[s.unit_id] = {
                  efficiency: s.efficiency_avg ? Number(s.efficiency_avg) : null,
                  production: s.production_sum ? Number(s.production_sum) : null,
                }
              }
            })
          }

          const formattedUnits: Unit[] = unitsData
            .filter((unit) => isValidCoordinates(unit.latitude, unit.longitude))
            .map((unit) => {
              const summary = summaryMap[unit.id]
              return {
                id: unit.id,
                unit_name: unit.unit_name,
                country: unit.country,
                region: unit.region,
                latitude: Number(unit.latitude),
                longitude: Number(unit.longitude),
                is_active: unit.is_active,
                efficiency: summary?.efficiency ?? null,
                latest_production: summary?.production ?? null,
                humidity: null,
                temperature: null,
              }
            })
          
          setAllUnits(formattedUnits)
          
          if (formattedUnits.length > 0) {
            const avgLat = formattedUnits.reduce((sum, u) => sum + u.latitude, 0) / formattedUnits.length
            const avgLng = formattedUnits.reduce((sum, u) => sum + u.longitude, 0) / formattedUnits.length
            
            setViewState({
              longitude: avgLng,
              latitude: avgLat,
              zoom: 2.5,
            })
          }
          
          applyRegionFilter(formattedUnits, regionFilter)
        }
      } catch (error) {
      } finally {
        setLoading(false)
      }
    }

    fetchUnits()
  }, [applyRegionFilter, regionFilter])

  const getMarkerColor = (unit: Unit) => {
    if (!unit.is_active) return '#FF5861'
    if (unit.efficiency !== null && unit.efficiency < 80) return '#FFBE00'
    return '#00A96E'
  }

  const handleMarkerClick = useCallback((e: any, unit: Unit) => {
    e.stopPropagation?.()
    if (isAdmin) {
      window.location.href = `/admin/units/${unit.id}`
    } else {
      window.location.href = `/units/${unit.id}`
    }
  }, [isAdmin])

  useEffect(() => {
    const fetchModalData = async (unitId: string) => {
      try {
        const today = new Date()
        const startDate = new Date(today)
        startDate.setDate(today.getDate() - 29)
        
        const startDateStr = startDate.toISOString().split('T')[0]
        const endDateStr = today.toISOString().split('T')[0]

        const { data: dailyData, error: dailyError } = await supabase
          .from('unit_daily_data')
          .select('production_liters, temperature, humidity')
          .eq('unit_id', unitId)
          .gte('date', startDateStr)
          .lte('date', endDateStr)

        if (dailyError) {
          console.error('Error fetching modal data:', dailyError)
          handleSupabaseError(dailyError)
        }

        if (dailyData && dailyData.length > 0) {
          const totalProduction = dailyData.reduce((sum, d) => sum + (Number(d.production_liters) || 0), 0)
          
          const temperatureValues = dailyData
            .map(d => d.temperature)
            .filter(t => t !== null && t !== undefined)
            .map(t => Number(t))
          const avgTemperature = temperatureValues.length > 0
            ? temperatureValues.reduce((sum, t) => sum + t, 0) / temperatureValues.length
            : null

          const humidityValues = dailyData
            .map(d => d.humidity)
            .filter(h => h !== null && h !== undefined)
            .map(h => Number(h))
          const avgHumidity = humidityValues.length > 0
            ? humidityValues.reduce((sum, h) => sum + h, 0) / humidityValues.length
            : null

          setUnitModalData(prev => ({
            ...prev,
            [unitId]: {
              production: totalProduction,
              humidity: avgHumidity,
              temperature: avgTemperature,
            }
          }))
        } else {
          setUnitModalData(prev => ({
            ...prev,
            [unitId]: {
              production: null,
              humidity: null,
              temperature: null,
            }
          }))
        }
      } catch (error) {
        console.error('Error in fetchModalData:', error)
        setUnitModalData(prev => ({
          ...prev,
          [unitId]: {
            production: null,
            humidity: null,
            temperature: null,
          }
        }))
      }
    }

    if (hoveredUnit && !fetchedUnitsRef.current.has(hoveredUnit)) {
      fetchedUnitsRef.current.add(hoveredUnit)
      fetchModalData(hoveredUnit)
    }
  }, [hoveredUnit])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader />
      </div>
    )
  }

  if (!mapboxToken) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-red-500 mb-4">Mapbox token is missing!</p>
          <p className="text-sm text-gray-600">
            Please add NEXT_PUBLIC_MAPBOX_TOKEN to your .env.local file
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative w-full h-full">
      <div className="absolute top-[28px] left-0 right-0 z-10 flex flex-row items-center gap-6 px-[28px] w-full">
        <div className="flex flex-row justify-between items-center px-6 py-4 gap-6 h-[80px] bg-white border border-[rgba(204,204,204,0.5)] rounded-[120px] flex-1 min-w-0">
          <CustomSelect
            value={regionFilter}
            onChange={(value) => setRegionFilter(value as RegionFilter)}
            options={[
              { value: 'all', label: 'All regions' },
              { value: 'europe', label: 'Europe' },
              { value: 'africa', label: 'Africa' },
              { value: 'north-america', label: 'North America' },
              { value: 'cyprus', label: 'Cyprus' },
              { value: 'south-africa', label: 'South Africa' },
              { value: 'antigua', label: 'Antigua' },
            ]}
            width="240px"
          />

          <div className="flex flex-row items-center gap-6 flex-shrink-0">
            <div className="flex flex-row items-center gap-[10px]">
              <div className="w-3 h-3 rounded-full bg-[#00A96E] flex-shrink-0"></div>
              <span className="font-poppins font-normal text-base leading-[125%] text-[#00A96E] whitespace-nowrap">Active</span>
            </div>
            <div className="flex flex-row items-center gap-[10px]">
              <div className="w-3 h-3 rounded-full bg-[#FF5861] flex-shrink-0"></div>
              <span className="font-poppins font-normal text-base leading-[125%] text-[#FF5861] whitespace-nowrap">Inactive</span>
            </div>
            <div className="flex flex-row items-center gap-[10px]">
              <div className="w-3 h-3 rounded-full bg-[#FFBE00] flex-shrink-0"></div>
              <span className="font-poppins font-normal text-base leading-[125%] text-[#FFBE00] whitespace-nowrap">Efficiency alert (&lt;80%)</span>
            </div>
          </div>
        </div>
      </div>

      <Map
        mapboxAccessToken={mapboxToken}
        longitude={viewState.longitude}
        latitude={viewState.latitude}
        zoom={viewState.zoom}
        onMove={evt => setViewState(evt.viewState)}
        style={{ width: '100%', height: '100%' }}
        mapStyle="mapbox://styles/mapbox/light-v11"
        reuseMaps
      >
        {units
          .filter((unit) => isValidCoordinates(unit.latitude, unit.longitude))
          .map((unit) => (
            <Marker
              key={unit.id}
              longitude={unit.longitude}
              latitude={unit.latitude}
              anchor="center"
            >
            <div
              className="cursor-pointer"
              onMouseEnter={() => setHoveredUnit(unit.id)}
              onMouseLeave={() => setHoveredUnit(null)}
              onClick={(e) => handleMarkerClick(e, unit)}
            >
              <div
                className="w-6 h-6 rounded-full border-2 border-white shadow-lg"
                style={{ backgroundColor: getMarkerColor(unit) }}
              />
            </div>
          </Marker>
        ))}

        {hoveredUnit && (() => {
          const unit = units.find((u) => u.id === hoveredUnit)
          if (!unit || !isValidCoordinates(unit.latitude, unit.longitude)) return null
          const modalData = unitModalData[unit.id]
          return (
            <Popup
              longitude={unit.longitude}
              latitude={unit.latitude}
              anchor="bottom"
              closeButton={false}
              closeOnClick={false}
            >
              <div className="p-3 min-w-[200px] relative">
                <div className="absolute top-2 right-2">
                  <span className="text-[10px] text-gray-400 font-normal">Last 30 days</span>
                </div>
                <div className="mb-2 mt-4">
                  <p className="text-xs text-gray-500">Unit Name</p>
                  <p className="font-semibold text-sm">{unit.unit_name}</p>
                </div>
                <div className="mb-2">
                  <p className="text-xs text-gray-500">Production (L)</p>
                  <div className="font-semibold text-sm">
                    {!modalData 
                      ? <Loader size={16} />
                      : modalData.production !== null && modalData.production !== undefined
                      ? modalData.production.toLocaleString()
                      : '-'}
                  </div>
                </div>
                <div className="mb-2">
                  <p className="text-xs text-gray-500">Humidity (%)</p>
                  <div className="font-semibold text-sm">
                    {!modalData 
                      ? <Loader size={16} />
                      : modalData.humidity !== null && modalData.humidity !== undefined
                      ? modalData.humidity.toFixed(1)
                      : '-'}
                  </div>
                </div>
                <div className="mb-2">
                  <p className="text-xs text-gray-500">Temperature (°C)</p>
                  <div className="font-semibold text-sm">
                    {!modalData 
                      ? <Loader size={16} />
                      : modalData.temperature !== null && modalData.temperature !== undefined
                      ? modalData.temperature.toFixed(1)
                      : '-'}
                  </div>
                </div>
              </div>
            </Popup>
          )
        })()}
      </Map>

      {!loading && units.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
          <div className="box-border flex flex-col items-center px-8 py-6 gap-3 w-[637px] h-[76px] bg-white border border-[rgba(204,204,204,0.5)] rounded-[24px]">
            <p className="w-[573px] h-7 font-roboto font-bold text-[24px] leading-[116.7%] text-center text-[rgba(0,0,0,0.87)] flex-none order-0 flex-grow-0">
              No units yet.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

