'use client'

import Image from 'next/image'

export const WandaLogo = () => {
  return (
    <div className="relative w-[240px] h-[130px] flex items-center justify-center">
      <Image
        src="/WandaWaterLogo.svg"
        alt="Wanda Water Logo"
        width={240}
        height={130}
        className="w-full h-full object-contain"
      />
    </div>
  )
}

