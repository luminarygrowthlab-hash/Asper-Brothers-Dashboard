'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { checkIsAdmin } from '@/lib/checkAdmin'
import { Sidebar } from '@/components/Sidebar'
import { SidebarType } from '@/components/Sidebar'
import { ImpactContent } from '@/components/ImpactContent'
import { PageContainer } from '@/components/PageContainer'
import { Loader } from '@/components/Loader'

export default function ImpactPage() {
  const router = useRouter()
  const [userType, setUserType] = useState<SidebarType>('user')

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        router.push('/')
        return
      }

      const user = session.user
      const isAdmin = await checkIsAdmin(user.id)
      
      setUserType(isAdmin ? 'admin' : 'user')
    }

    checkUser()
  }, [router])

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <Sidebar type={userType} />
      <div className="flex-1 bg-white overflow-y-auto">
        <PageContainer>
          <ImpactContent />
        </PageContainer>
      </div>
    </div>
  )
}

