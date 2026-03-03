'use client'

import { CircularProgress } from '@mui/material'

interface LoaderProps {
  size?: number
  color?: string
}

export const Loader = ({ size = 40, color = '#63BAFF' }: LoaderProps) => {
  return (
    <div className="flex items-center justify-center">
      <CircularProgress 
        size={size} 
        sx={{ color }} 
      />
    </div>
  )
}
