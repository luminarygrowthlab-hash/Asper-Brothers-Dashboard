'use client'

import { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Alert } from '@mui/material'
import { useRouter } from 'next/navigation'
import { AuthCard } from '../AuthCard'
import { CustomInput } from '../CustomInput'
import { PrimaryButton } from '../PrimaryButton'
import { supabase } from '@/lib/supabase'
import { APIError } from '@/lib/api-error'

const resetPasswordSchema = yup.object({
  password: yup.string().required('Password is required').min(6, 'Password must be at least 6 characters'),
  confirmPassword: yup.string()
    .required('Please confirm your password')
    .oneOf([yup.ref('password')], 'Passwords do not match'),
})

type ResetPasswordFormData = yup.InferType<typeof resetPasswordSchema>

export const ResetPasswordCard = () => {
  const router = useRouter()
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormData>({
    resolver: yupResolver(resetPasswordSchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  })

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        setMessage({ 
          type: 'error', 
          text: 'Link expired or is invalid. Please request a new link.' 
        })
        setTimeout(() => {
          router.push('/forgot-password')
        }, 3000)
      }
    }
    checkSession()
  }, [router])

  const onSubmit = async (data: ResetPasswordFormData) => {
    setMessage(null)

    try {
      const { error } = await supabase.auth.updateUser({
        password: data.password,
      })

      if (error) {
        throw new APIError(400, error.message || 'Failed to update password', 'BadRequest')
      }

      setMessage({ type: 'success', text: 'Password changed successfully!' })
      
      setTimeout(() => {
        router.push('/')
      }, 2000)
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
          name="password"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              type="password"
              placeholder="New password"
              fullWidth
              disabled={isSubmitting}
              autoComplete="new-password"
              error={!!errors.password}
              helperText={errors.password?.message}
            />
          )}
        />
        <Controller
          name="confirmPassword"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              type="password"
              placeholder="Confirm new password"
              fullWidth
              disabled={isSubmitting}
              autoComplete="new-password"
              error={!!errors.confirmPassword}
              helperText={errors.confirmPassword?.message}
            />
          )}
        />
        <PrimaryButton
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Saving...' : 'Reset password'}
        </PrimaryButton>
      </form>
    </AuthCard>
  )
}

