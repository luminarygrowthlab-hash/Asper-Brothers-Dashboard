'use client'

import { ReactNode } from 'react'

interface PageContainerProps {
  children: ReactNode
}

export const PageContainer = ({ children }: PageContainerProps) => {
  return (
    <div className="w-full min-h-screen bg-white">
      <div className="max-w-[1200px] ml-[30px] pr-[30px] py-7">
        {children}
      </div>
    </div>
  )
}

