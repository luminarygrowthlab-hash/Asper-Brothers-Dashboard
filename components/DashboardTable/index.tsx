'use client'

import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  ColumnDef,
  SortingState,
} from '@tanstack/react-table'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowUpward, ArrowDownward, Info, ChevronLeft, ChevronRight } from '@mui/icons-material'
import { CustomSelect } from '../CustomSelect'

interface UnitData {
  unitId: string
  unitName: string
  location: string
  production: number
  uptime: number
  efficiency: number | null
  status: 'Active' | 'Inactive'
}

interface DashboardTableProps {
  data: UnitData[]
}

export const DashboardTable = ({ data }: DashboardTableProps) => {
  const router = useRouter()
  const [sorting, setSorting] = useState<SortingState>([])

  const columns: ColumnDef<UnitData>[] = [
    {
      accessorKey: 'unitName',
      header: 'Unit Name',
      cell: (info) => {
        const row = info.row.original
        return (
          <span 
            className="font-roboto font-bold text-[14px] leading-[20px] text-[#63BAFF] cursor-pointer hover:underline"
            onClick={(e) => {
              e.stopPropagation()
              router.push(`/units/${row.unitId}`)
            }}
          >
            {info.getValue() as string}
          </span>
        )
      },
    },
    {
      accessorKey: 'location',
      header: 'Location',
      cell: (info) => (
        <span className="font-roboto font-normal text-[14px] leading-[20px] text-[#1F2937]">
          {info.getValue() as string}
        </span>
      ),
    },
    {
      accessorKey: 'production',
      header: 'Production (L)',
      cell: (info) => (
        <span className="font-roboto font-bold text-[14px] leading-[20px] text-[#1F2937]">
          {(info.getValue() as number).toLocaleString()}
        </span>
      ),
    },
    {
      accessorKey: 'uptime',
      header: 'Uptime (%)',
      cell: (info) => (
        <span className="font-roboto font-bold text-[14px] leading-[20px] text-[#1F2937]">
          {(info.getValue() as number).toFixed(0)}
        </span>
      ),
    },
    {
      accessorKey: 'efficiency',
      header: () => (
        <div className="flex items-center gap-1">
          <span className="font-roboto font-bold text-[12px] leading-[16px] text-[#1F2937] opacity-60">
            Efficiency
          </span>
          <Info
            sx={{
              width: '18px',
              height: '18px',
              color: '#1F2937',
              opacity: 0.6,
              cursor: 'help',
            }}
          />
        </div>
      ),
      cell: (info) => {
        const value = info.getValue() as number | null
        return (
          <span className="font-roboto font-bold text-[14px] leading-[20px] text-[#1F2937]">
            {value !== null ? `${value.toFixed(1)}%` : '-'}
          </span>
        )
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: (info) => {
        const status = info.getValue() as string
        return (
          <span
            className={`font-roboto font-bold text-[14px] leading-[20px] ${
              status === 'Active' ? 'text-[#00A96E]' : 'text-[#9CA3AF]'
            }`}
          >
            {status}
          </span>
        )
      },
    },
  ]

  const table = useReactTable({
    data,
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
    <div className="w-full bg-[#FAFAFA] border border-[rgba(204,204,204,0.5)] rounded-[12px] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="box-border text-left bg-white border-b border-[#E5E6E6] cursor-pointer"
                    style={{ padding: '12px 16px 12px 24px', height: '40px' }}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-roboto font-bold text-[12px] leading-[16px] text-[#1F2937] opacity-60">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </span>
                      {header.column.getCanSort() && (
                        <span className="flex flex-col">
                          {header.column.getIsSorted() === 'asc' ? (
                            <ArrowUpward sx={{ width: '14px', height: '14px', color: '#9CA3AF' }} />
                          ) : header.column.getIsSorted() === 'desc' ? (
                            <ArrowDownward sx={{ width: '14px', height: '14px', color: '#9CA3AF' }} />
                          ) : (
                            <div className="flex flex-col -space-y-1">
                              <ArrowUpward sx={{ width: '10px', height: '10px', color: '#D1D5DB' }} />
                              <ArrowDownward sx={{ width: '10px', height: '10px', color: '#D1D5DB' }} />
                            </div>
                          )}
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-b border-[#E5E6E6]">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="box-border text-left bg-white" style={{ padding: '12px 16px 12px 24px', height: '56px', borderBottom: '1px solid #E5E6E6' }}>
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
            {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}-{Math.min(
              (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
              table.getRowCount()
            )} of {table.getRowCount()}
          </div>
          <div className="flex flex-row items-start gap-0">
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="w-6 h-6 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft
                sx={{
                  width: '24px',
                  height: '24px',
                  color: 'rgba(0, 0, 0, 0.56)',
                }}
              />
            </button>
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="w-6 h-6 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronRight
                sx={{
                  width: '24px',
                  height: '24px',
                  color: 'rgba(0, 0, 0, 0.56)',
                }}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

