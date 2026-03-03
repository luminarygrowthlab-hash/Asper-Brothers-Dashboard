'use client'

import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Alert } from '@mui/material'
import { AuthCard } from '../AuthCard'
import { CustomInput } from '../CustomInput'
import { PrimaryButton } from '../PrimaryButton'
import { supabase } from '@/lib/supabase'
import { APIError } from '@/lib/api-error'

const forgotPasswordSchema = yup.object({
  email: yup.string().required('Email is required').email('Invalid email address'),
})

type ForgotPasswordFormData = yup.InferType<typeof forgotPasswordSchema>

export const ForgotPasswordCard = () => {
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const {
    control,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: yupResolver(forgotPasswordSchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
    defaultValues: {
      email: '',
    },
  })

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setMessage(null)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })

      if (error) {
        throw new APIError(400, error.message || 'Failed to send reset email', 'BadRequest')
      }

      setMessage({ 
        type: 'success', 
        text: 'Password reset link has been sent to your email!' 
      })
    } catch (error: any) {
      const errorMessage = error instanceof APIError ? error.message : error.message || 'An error occurred'
      setMessage({ type: 'error', text: errorMessage })
    }
  }

  return (
    <AuthCard>
      <form className="flex flex-col items-start p-0 gap-6 w-full max-w-[428px]" onSubmit={handleSubmit(onSubmit)}>
        {message && (
          <Alert severity={message.type} className="w-full">
            {message.text}
          </Alert>
        )}
        <Controller
          name="email"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              placeholder="Email"
              type="email"
              fullWidth
              disabled={isSubmitting}
              autoComplete="email"
              error={!!errors.email}
              helperText={errors.email?.message}
            />
          )}
        />
        <PrimaryButton
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Sending...' : 'Send magic link'}
        </PrimaryButton>
      </form>
    </AuthCard>
  )
}

