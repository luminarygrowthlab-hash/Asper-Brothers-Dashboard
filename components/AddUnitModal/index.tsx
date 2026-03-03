'use client'

import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Close } from '@mui/icons-material'

const addUnitSchema = yup.object({
  unit_name: yup.string().required('Unit name is required'),
  country: yup.string().optional(),
  region: yup.string().optional(),
  latitude: yup.string().optional(),
  longitude: yup.string().optional(),
  is_active: yup.boolean().required(),
})

type AddUnitFormData = {
  unit_name: string
  country?: string | undefined
  region?: string | undefined
  latitude?: string | undefined
  longitude?: string | undefined
  is_active: boolean
}

interface AddUnitModalProps {
  isOpen: boolean
  onClose: () => void
  onAdd: (unit: {
    unit_name: string
    country: string | null
    region: string | null
    latitude: number | null
    longitude: number | null
    is_active: boolean
  }) => void
}

export const AddUnitModal = ({ isOpen, onClose, onAdd }: AddUnitModalProps) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddUnitFormData>({
    resolver: yupResolver(addUnitSchema) as any,
    defaultValues: {
      unit_name: '',
      country: undefined,
      region: undefined,
      latitude: undefined,
      longitude: undefined,
      is_active: true,
    },
  })

  if (!isOpen) return null

  const onSubmit = (data: AddUnitFormData) => {
    const parseNumber = (val: string | undefined): number | null => {
      if (!val || val.trim() === '') return null
      const num = parseFloat(val.trim())
      return isNaN(num) ? null : num
    }

    onAdd({
      unit_name: data.unit_name.trim(),
      country: data.country?.trim() || null,
      region: data.region?.trim() || null,
      latitude: parseNumber(data.latitude),
      longitude: parseNumber(data.longitude),
      is_active: data.is_active,
    })

    reset()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div 
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={onClose}
      />
      <div className="relative flex flex-col items-center justify-center px-8 py-6 gap-6 w-[600px] bg-white rounded-[24px] shadow-[0px_1px_18px_rgba(0,0,0,0.12),0px_6px_10px_rgba(0,0,0,0.14),0px_3px_5px_-1px_rgba(0,0,0,0.2)]">
        <div className="flex flex-col items-start gap-6 w-full">
          <div className="flex flex-row items-center justify-between w-full">
            <h2 className="font-roboto font-bold text-[24px] leading-[100%] text-black">
              Add Unit
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <Close sx={{ width: '24px', height: '24px', color: '#1F2937' }} />
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6 w-full">
            <div className="flex flex-col gap-2">
              <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                Unit Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                {...register('unit_name')}
                className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                placeholder="e.g., CY-01"
              />
              {errors.unit_name && (
                <span className="text-red-500 text-sm">{errors.unit_name.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                Country
              </label>
              <input
                type="text"
                {...register('country')}
                className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                placeholder="e.g., Cyprus"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                Region
              </label>
              <input
                type="text"
                {...register('region')}
                className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                placeholder="e.g., Paphos"
              />
            </div>

            <div className="flex flex-row gap-4">
              <div className="flex flex-col gap-2 flex-1">
                <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                  Latitude
                </label>
                <input
                  type="number"
                  step="any"
                  {...register('latitude')}
                  className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                  placeholder="e.g., 34.77"
                />
              </div>

              <div className="flex flex-col gap-2 flex-1">
                <label className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937]">
                  Longitude
                </label>
                <input
                  type="number"
                  step="any"
                  {...register('longitude')}
                  className="w-full px-4 py-3 bg-white border border-[rgba(204,204,204,0.5)] rounded-[12px] font-roboto font-normal text-sm text-[#1F2937] outline-none focus:border-[#63BAFF]"
                  placeholder="e.g., 32.42"
                />
              </div>
            </div>

            <div className="flex flex-row items-center gap-2">
              <input
                type="checkbox"
                id="is_active"
                {...register('is_active')}
                className="w-5 h-5 rounded border-[rgba(204,204,204,0.5)] text-[#63BAFF] focus:ring-[#63BAFF]"
              />
              <label htmlFor="is_active" className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937] cursor-pointer">
                Active
              </label>
            </div>

            <div className="flex flex-row items-start justify-end gap-6 w-full pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-white border border-black rounded-[120px] cursor-pointer"
              >
                <span className="font-roboto font-medium text-sm leading-[26px] tracking-[0.46px] text-black">
                  Cancel
                </span>
              </button>
              <button
                type="submit"
                className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-[#63BAFF] rounded-[120px] cursor-pointer"
              >
                <span className="font-roboto font-bold text-sm leading-[26px] tracking-[0.46px] text-white">
                  Add Unit
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

