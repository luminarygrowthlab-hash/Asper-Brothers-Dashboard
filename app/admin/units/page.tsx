'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { PageContainer } from '@/components/PageContainer'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  ColumnDef,
  SortingState,
} from '@tanstack/react-table'
import { ArrowUpward, ArrowDownward, ChevronLeft, ChevronRight, Add } from '@mui/icons-material'
import { CustomSelect } from '@/components/CustomSelect'
import { handleSupabaseError } from '@/lib/supabase-error'
import toast from 'react-hot-toast'
import { AddUnitModal } from '@/components/AddUnitModal'
import { invariant } from '@/lib/invariant'
import { Loader } from '@/components/Loader'

interface Unit {
  id: string
  unit_name: string
  country: string | null
  region: string | null
  latitude: number | null
  longitude: number | null
  is_active: boolean
  created_at: string
  internal_temp?: number | null
  external_temp?: number | null
  humidity?: number | null
}

export default function AdminUnitsPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [units, setUnits] = useState<Unit[]>([])
  const [sorting, setSorting] = useState<SortingState>([])
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  const fetchUnitsWithMetrics = async () => {
    const { data: unitsData, error: unitsError } = await supabase
      .from('units')
      .select('*')
      .order('created_at', { ascending: false })

    if (unitsError) handleSupabaseError(unitsError)

    if (unitsData && unitsData.length > 0) {
      const unitsWithMetrics = await Promise.all(
        unitsData.map(async (unit) => {
          const { data: latestData } = await supabase
            .from('unit_daily_data')
            .select('temperature, external_temperature, humidity')
            .eq('unit_id', unit.id)
            .order('date', { ascending: false })
            .limit(1)
            .maybeSingle()

          return {
            ...unit,
            internal_temp: latestData?.temperature != null ? Number(latestData.temperature) : null,
            external_temp: latestData?.external_temperature != null ? Number(latestData.external_temperature) : null,
            humidity: latestData?.humidity != null ? Number(latestData.humidity) : null,
          }
        })
      )
      setUnits(unitsWithMetrics)
    } else if (unitsData) {
      setUnits(unitsData)
    }
  }

  useEffect(() => {
    const loadUnits = async () => {
      await fetchUnitsWithMetrics()
      setLoading(false)
    }
    loadUnits()
  }, [])

  const handleAddUnit = async (unitData: {
    unit_name: string
    country: string | null
    region: string | null
    latitude: number | null
    longitude: number | null
    is_active: boolean
  }) => {
    try {
      const { error } = await supabase
        .from('units')
        .insert([unitData])

      if (error) handleSupabaseError(error)

      await fetchUnitsWithMetrics()
      toast.success('Unit created successfully!')
    } catch (error) {
      console.error('Error adding unit:', error)
      toast.error('Failed to create unit')
    }
  }

  const columns: ColumnDef<Unit>[] = [
    {
      accessorKey: 'unit_name',
      header: 'Unit Name',
      cell: (info) => {
        const unit = info.row.original
        return (
          <span
            className="font-roboto font-bold text-[14px] leading-[20px] text-[#63BAFF] cursor-pointer hover:underline"
            onClick={() => router.push(`/admin/units/${unit.id}`)}
          >
            {info.getValue() as string}
          </span>
        )
      },
    },
    {
      accessorKey: 'country',
      header: 'Country',
      cell: (info) => (
        <span className="font-roboto font-normal text-[14px] leading-[20px] text-[#1F2937]">
          {info.getValue() as string || '-'}
        </span>
      ),
    },
    {
      accessorKey: 'region',
      header: 'Region',
      cell: (info) => (
        <span className="font-roboto font-normal text-[14px] leading-[20px] text-[#1F2937]">
          {info.getValue() as string || '-'}
        </span>
      ),
    },
    {
      accessorKey: 'latitude',
      header: 'Latitude',
      cell: (info) => {
        const value = info.getValue() as number | null
        return (
          <span className="font-roboto font-normal text-[14px] leading-[20px] text-[#1F2937]">
            {value !== null ? value.toFixed(4) : '-'}
          </span>
        )
      },
    },
    {
      accessorKey: 'longitude',
      header: 'Longitude',
      cell: (info) => {
        const value = info.getValue() as number | null
        return (
          <span className="font-roboto font-normal text-[14px] leading-[20px] text-[#1F2937]">
            {value !== null ? value.toFixed(4) : '-'}
          </span>
        )
      },
    },
    {
      accessorKey: 'internal_temp',
      header: 'Internal Temp (°C)',
      cell: (info) => {
        const value = info.getValue() as number | null | undefined
        return (
          <span className="font-roboto font-normal text-[14px] leading-[20px] text-[#1F2937]">
            {value != null ? `${Math.round(value)}°C` : '-'}
          </span>
        )
      },
    },
    {
      accessorKey: 'external_temp',
      header: 'External Temp (°C)',
      cell: (info) => {
        const value = info.getValue() as number | null | undefined
        return (
          <span className="font-roboto font-normal text-[14px] leading-[20px] text-[#1F2937]">
            {value != null ? `${Math.round(value)}°C` : '-'}
          </span>
        )
      },
    },
    {
      accessorKey: 'humidity',
      header: 'Humidity (%)',
      cell: (info) => {
        const value = info.getValue() as number | null | undefined
        return (
          <span className="font-roboto font-normal text-[14px] leading-[20px] text-[#1F2937]">
            {value != null ? `${value.toFixed(1)}%` : '-'}
          </span>
        )
      },
    },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: (info) => {
        const isActive = info.getValue() as boolean
        return (
          <span
            className={`font-roboto font-bold text-[14px] leading-[20px] ${
              isActive ? 'text-[#00A96E]' : 'text-[#9CA3AF]'
            }`}
          >
            {isActive ? 'Active' : 'Inactive'}
          </span>
        )
      },
    },
  ]

  const table = useReactTable({
    data: units,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    state: {
      sorting,
    },
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  })

  return (
    <div className="flex-1 bg-white overflow-y-auto">
      {loading ? (
        <div className="flex items-center justify-center h-full">
          <Loader />
        </div>
      ) : (
        <PageContainer>
          <div className="flex flex-col items-start gap-8 w-full">
            <div className="flex flex-row items-center justify-between w-full">
              <h1 className="font-poppins font-medium text-2xl leading-[125%] text-black">
                Units
              </h1>
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-[#63BAFF] text-white rounded-[12px] font-roboto font-normal text-sm hover:bg-[#4fa8e8] transition-colors"
              >
                <Add sx={{ width: '20px', height: '20px' }} />
                Add Unit
              </button>
            </div>

            <div className="w-full bg-[#FAFAFA] border border-[rgba(204,204,204,0.5)] rounded-[12px] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    {table.getHeaderGroups().map((headerGroup) => (
                      <tr key={headerGroup.id} className="border-b border-[#E5E6E6]">
                        {headerGroup.headers.map((header) => (
                          <th
                            key={header.id}
                            className="px-6 py-4 text-left"
                            style={{ width: header.getSize() !== 150 ? header.getSize() : undefined }}
                          >
                            {header.isPlaceholder ? null : (
                              <div
                                className="flex items-center gap-2 cursor-pointer select-none"
                                onClick={header.column.getToggleSortingHandler()}
                              >
                                <span className="font-roboto font-bold text-[12px] leading-[16px] text-[#1F2937] uppercase tracking-[0.4px]">
                                  {flexRender(header.column.columnDef.header, header.getContext())}
                                </span>
                                {header.column.getCanSort() && (
                                  <div className="flex flex-col">
                                    {header.column.getIsSorted() === 'asc' ? (
                                      <ArrowUpward sx={{ width: '16px', height: '16px', color: '#1F2937' }} />
                                    ) : header.column.getIsSorted() === 'desc' ? (
                                      <ArrowDownward sx={{ width: '16px', height: '16px', color: '#1F2937' }} />
                                    ) : (
                                      <div className="flex flex-col">
                                        <ArrowUpward sx={{ width: '12px', height: '12px', color: '#9CA3AF', opacity: 0.5 }} />
                                        <ArrowDownward sx={{ width: '12px', height: '12px', color: '#9CA3AF', opacity: 0.5, marginTop: '-8px' }} />
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody>
                    {table.getRowModel().rows.map((row) => (
                      <tr key={row.id} className="border-b border-[#E5E6E6] hover:bg-gray-50 transition-colors">
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="px-6 py-4">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-row items-center justify-between px-6 py-3 border-t border-[#E5E6E6]">
                <div className="flex flex-row items-center gap-2">
                  <span className="font-roboto font-normal text-[12px] leading-[166%] tracking-[0.4px] text-[rgba(0,0,0,0.87)]">
                    Rows per page:
                  </span>
                  <CustomSelect
                    value={table.getState().pagination.pageSize.toString()}
                    onChange={(value) => table.setPageSize(Number(value))}
                    options={[10, 20, 30, 50].map((pageSize) => ({
                      value: pageSize.toString(),
                      label: pageSize.toString(),
                    }))}
                    variant="compact"
                  />
                </div>
                <div className="flex flex-row items-center gap-[10px]">
                  <div className="font-roboto font-normal text-[12px] leading-[166%] tracking-[0.4px] text-[rgba(0,0,0,0.87)]">
                    {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}-
                    {Math.min(
                      (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                      table.getFilteredRowModel().rows.length
                    )}{' '}
                    of {table.getFilteredRowModel().rows.length}
                  </div>
                  <button
                    onClick={() => table.previousPage()}
                    disabled={!table.getCanPreviousPage()}
                    className="p-1 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft sx={{ width: '24px', height: '24px', color: '#1F2937' }} />
                  </button>
                  <button
                    onClick={() => table.nextPage()}
                    disabled={!table.getCanNextPage()}
                    className="p-1 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight sx={{ width: '24px', height: '24px', color: '#1F2937' }} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <AddUnitModal
            isOpen={isAddModalOpen}
            onClose={() => setIsAddModalOpen(false)}
            onAdd={handleAddUnit}
          />
        </PageContainer>
      )}
    </div>
  )
}

