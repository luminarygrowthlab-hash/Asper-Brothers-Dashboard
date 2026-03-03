'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { checkIsAdmin } from '@/lib/checkAdmin'
import { Loader } from '@/components/Loader'

export default function MapPage() {
  const router = useRouter()

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        router.push('/')
        return
      }

      const isAdmin = await checkIsAdmin(session.user.id)
      router.push(isAdmin ? '/admin/map' : '/dashboard')
    }

    checkUser()
  }, [router])

  return (
    <div className="flex items-center justify-center h-screen w-full">
      <Loader />
    </div>
  )
}

