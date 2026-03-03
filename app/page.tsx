'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { LoginPage } from '@/components/LoginPage'
import { checkIsAdmin } from '@/lib/checkAdmin'

export default function Home() {
  const router = useRouter()

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (session) {
        const isAdmin = await checkIsAdmin(session.user.id)
        router.push(isAdmin ? '/admin' : '/dashboard')
      }
    }

    checkSession()
  }, [router])

  return <LoginPage />
}


