'use client'

import { WandaLogo } from '../WandaLogo'

interface AuthCardProps {
  children: React.ReactNode
}

export const AuthCard = ({ children }: AuthCardProps) => {
  return (
    <div className="flex flex-col md:flex-row w-full md:w-[1048px] h-auto md:h-[624px] bg-white rounded-[16px] overflow-hidden">
      <div className="w-full md:w-[524px] h-[200px] md:h-[624px] bg-white flex justify-center items-center relative">
        <WandaLogo />
      </div>
      <div className="flex flex-col justify-center items-center py-[32px] px-[24px] md:py-[44px] md:px-[48px] pb-[32px] md:pb-[56px] w-full md:w-[524px] min-h-[400px] md:h-[624px] bg-[#FAFAFA] flex-grow">
        {children}
      </div>
    </div>
  )
}

