'use client'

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

interface PreviewModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  formData: FormData | null
}

export const PreviewModal = ({ isOpen, onClose, onConfirm, formData }: PreviewModalProps) => {
  if (!isOpen || !formData) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center py-4">
      <div 
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={onClose}
      />
      <div className="relative flex flex-col items-center justify-center px-8 py-6 gap-6 w-[500px] bg-white rounded-[24px] shadow-[0px_1px_18px_rgba(0,0,0,0.12),0px_6px_10px_rgba(0,0,0,0.14),0px_3px_5px_-1px_rgba(0,0,0,0.2)] max-h-[90vh] overflow-y-auto">
        <div className="flex flex-col items-center gap-6 w-full">
          <h2 className="font-roboto font-bold text-[24px] leading-[100%] text-black w-full text-center">
            Do you want to accept?
          </h2>
          
          <p className="font-roboto font-normal text-sm leading-[20px] text-[#1F2937] w-full text-center">
            Confirm your decision to proceed
          </p>

          <div className="flex flex-row items-center justify-center gap-6 w-full pt-4">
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
              type="button"
              onClick={onConfirm}
              className="flex flex-col justify-center items-center px-[22px] py-2 w-[178px] h-[42px] bg-[#63BAFF] rounded-[120px] cursor-pointer"
            >
              <span className="font-roboto font-bold text-sm leading-[26px] tracking-[0.46px] text-white">
                Confirm Upload
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

