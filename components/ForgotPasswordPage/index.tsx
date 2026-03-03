'use client'

import { ForgotPasswordCard } from '../ForgotPasswordCard'

export const ForgotPasswordPage = () => {
  return (
    <div className="flex flex-col md:flex-row justify-center items-center p-[16px] md:p-20 min-h-screen w-full bg-[#08263A]">
      <div className="flex flex-col md:flex-row justify-center items-center p-0 w-full md:w-[1048px] max-w-full h-auto md:h-[624px] min-h-auto md:min-h-[624px] bg-white shadow-[0px_20px_25px_-5px_rgba(0,0,0,0.1),0px_8px_10px_-6px_rgba(0,0,0,0.1)] rounded-[16px]">
        <ForgotPasswordCard />
      </div>
    </div>
  )
}

