'use client'

import { forwardRef } from 'react'
import { TextField, TextFieldProps } from '@mui/material'

export interface CustomInputProps extends Omit<TextFieldProps, 'className'> {
  className?: string
}

export const CustomInput = forwardRef<HTMLDivElement, CustomInputProps>(
  ({ className, ...props }, ref) => {
    return (
      <TextField
        ref={ref}
        {...props}
        className={`w-full max-w-[428px] h-12 rounded-[120px] ${className || ''}`}
        sx={{
        '& .MuiOutlinedInput-root': {
          borderRadius: '120px',
          height: '48px',
          minHeight: '48px',
          padding: '12px 16px',
          background: '#FFFFFF',
          '& fieldset': {
            border: '1px solid',
            borderColor: 'rgba(18, 35, 70, 0.2)',
          },
          '&:hover fieldset': {
            borderColor: 'rgba(18, 35, 70, 0.2)',
          },
          '&.Mui-focused fieldset': {
            borderColor: 'rgba(18, 35, 70, 0.2)',
          },
        },
        '& .MuiInputBase-input': {
          fontFamily: 'var(--font-roboto), Roboto, sans-serif',
          fontStyle: 'normal',
          fontWeight: 400,
          fontSize: '14px',
          lineHeight: '24px',
          color: '#1F2937',
          padding: 0,
          '&::placeholder': {
            color: '#9CA3AF',
            opacity: 1,
          },
          '&:-webkit-autofill': {
            WebkitBoxShadow: '0 0 0 1000px #FFFFFF inset',
            WebkitTextFillColor: '#1F2937',
            transition: 'background-color 5000s ease-in-out 0s',
          },
          '&:-webkit-autofill:hover': {
            WebkitBoxShadow: '0 0 0 1000px #FFFFFF inset',
            WebkitTextFillColor: '#1F2937',
          },
          '&:-webkit-autofill:focus': {
            WebkitBoxShadow: '0 0 0 1000px #FFFFFF inset',
            WebkitTextFillColor: '#1F2937',
          },
        },
        '& .MuiFormHelperText-root': {
          marginTop: '4px',
          marginLeft: '16px',
          fontSize: '12px',
        },
      }}
    />
    )
  }
)

