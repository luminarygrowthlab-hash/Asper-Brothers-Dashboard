'use client'

import { Button, ButtonProps } from '@mui/material'
import { buttonStyles } from './styles'

export interface PrimaryButtonProps extends ButtonProps {
  children: React.ReactNode
}

export const PrimaryButton = ({ children, sx, ...props }: PrimaryButtonProps) => {
  return (
    <Button
      {...props}
      fullWidth
      sx={[buttonStyles, sx] as any}
    >
      {children}
    </Button>
  )
}
