'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { checkIsAdmin } from '@/lib/checkAdmin'
import { Sidebar } from '@/components/Sidebar'
import { SidebarType } from '@/components/Sidebar'
import { Loader } from '@/components/Loader'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const [isAuthorized, setIsAuthorized] = useState(false)

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        router.push('/')
        return
      }

      const user = session.user
      const isAdmin = await checkIsAdmin(user.id)
      
      if (!isAdmin) {
        router.push('/dashboard')
        return
      }
      
      setIsAuthorized(true)
    }

    checkUser()
  }, [router])

  if (!isAuthorized) {
    return (
      <div className="flex items-center justify-center h-screen w-full">
        <Loader />
      </div>
    )
  }

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <Sidebar type="admin" />
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {children}
      </div>
    </div>
  )
}
