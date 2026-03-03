'use client'

interface DashboardKPICardProps {
  title: string
  value: string
}

export const DashboardKPICard = ({ title, value }: DashboardKPICardProps) => {
  const parseValue = (val: string) => {
    const match = val.match(/^([\d.]+)([a-zA-Z%]+)$/)
    if (match) {
      return { number: match[1], unit: match[2] }
    }
    return { number: val, unit: '' }
  }

  const { number, unit } = parseValue(value)

  return (
    <div className="relative w-full h-[200px] bg-white border border-[rgba(204,204,204,0.5)] rounded-[24px]">
      <div className="absolute left-4 md:left-6 lg:left-8 top-[calc(50%-54px)] flex flex-col items-start gap-2 md:gap-[10px] pr-4 md:pr-6 lg:pr-8 w-[calc(100%-32px)] md:w-[calc(100%-48px)] lg:w-[calc(100%-64px)]">
        <div className="font-poppins font-medium text-sm md:text-sm lg:text-[14px] leading-[125%] text-[#9CA3AF]">
          {title}
        </div>
        <div className="flex flex-row items-baseline gap-0 w-full">
          <span className="font-poppins font-bold text-5xl md:text-3xl lg:text-4xl xl:text-5xl 2xl:text-[64px] leading-[125%] text-[#08263A]">
            {number}
          </span>
          {unit && (
            <span className="font-poppins font-bold text-2xl md:text-base lg:text-lg xl:text-xl 2xl:text-[32px] leading-[125%] text-[#08263A]">
              {unit}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

