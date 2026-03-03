'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Alert } from '@mui/material'
import { AuthCard } from '../AuthCard'
import { CustomInput } from '../CustomInput'
import { PrimaryButton } from '../PrimaryButton'
import { supabase } from '@/lib/supabase'
import { APIError } from '@/lib/api-error'
import { checkIsAdmin } from '@/lib/checkAdmin'

const loginSchema = yup.object({
  email: yup.string().required('Email is required').email('Invalid email address'),
  password: yup.string().required('Password is required'),
})

type LoginFormData = yup.InferType<typeof loginSchema>

export const LoginCard = () => {
  const router = useRouter()
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const {
    control,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = useForm<LoginFormData>({
    resolver: yupResolver(loginSchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const onSubmit = async (data: LoginFormData) => {
    setMessage(null)
    
    try {
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      })

      if (error) {
        throw new APIError(401, error.message || 'Invalid credentials', 'Unauthorized')
      }

      if (authData.user) {
        const isAdmin = await checkIsAdmin(authData.user.id)
        router.push(isAdmin ? '/admin' : '/dashboard')
      } else {
        router.push('/dashboard')
      }
    } catch (error: any) {
      const errorMessage = error instanceof APIError ? error.message : error.message || 'An error occurred'
      setMessage({ type: 'error', text: errorMessage })
    }
  }

  return (
    <AuthCard>
      <form 
        className="flex flex-col items-start p-0 gap-6 w-full max-w-[428px]" 
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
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
        <Controller
          name="password"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              type="password"
              placeholder="Password"
              fullWidth
              disabled={isSubmitting}
              autoComplete="current-password"
              error={!!errors.password}
              helperText={errors.password?.message}
            />
          )}
        />
        <PrimaryButton
          type="submit"
          disabled={isSubmitting}
          onClick={(e) => {
            if (isSubmitting) {
              e.preventDefault()
            }
          }}
        >
          {isSubmitting ? 'Logging in...' : 'Login'}
        </PrimaryButton>
        <div className="flex flex-col justify-center items-end p-0 gap-[10px] w-full max-w-[428px] h-12">
          <a
            href="/forgot-password"
            className="w-[203px] h-12 min-h-12 flex flex-row justify-center items-center px-4 gap-2 drop-shadow-[0px_1px_2px_rgba(0,0,0,0.05)] rounded-lg font-inter font-semibold text-sm leading-[14px] text-[#122346] no-underline hover:underline"
          >
            Forgot your password
          </a>
        </div>
      </form>
    </AuthCard>
  )
}

