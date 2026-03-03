'use client'

import CssBaseline from '@mui/material/CssBaseline'
import { Toaster } from 'react-hot-toast'

export function CssBaselineWrapper({ children }: { children: React.ReactNode }) {
  return (
    <>
      <CssBaseline />
      <Toaster position="top-right" />
      {children}
    </>
  )
}

