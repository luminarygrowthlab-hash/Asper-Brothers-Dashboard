'use client'

import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { SidebarType } from '../Sidebar'

interface LogoutButtonProps {
  type: SidebarType
}

export const LogoutButton = ({ type }: LogoutButtonProps) => {
  const router = useRouter()
  const isAdmin = type === 'admin'

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  return (
    <button
      onClick={handleLogout}
      className="flex flex-row items-center px-4 gap-2 w-[194px] h-9 rounded-lg no-underline border-none cursor-pointer mt-auto"
      style={{
        backgroundColor: 'transparent',
        color: '#FFFFFF',
        fontFamily: 'var(--font-roboto), Roboto, sans-serif',
        fontSize: '16px',
        lineHeight: '28px',
        fontWeight: 400,
      }}
    >
      <span className="flex items-center font-roboto text-base leading-7 flex-grow">
        Logout
      </span>
    </button>
  )
}



