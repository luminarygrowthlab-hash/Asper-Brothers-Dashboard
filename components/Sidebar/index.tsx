'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import { Menu, Close } from '@mui/icons-material'
import { SidebarMenuItem } from '../SidebarMenuItem'
import { LogoutButton } from '../LogoutButton'

export type SidebarType = 'admin' | 'user'

interface SidebarProps {
  type: SidebarType
}

interface MenuItem {
  label: string
  icon: string
  href: string
}

const userMenuItems: MenuItem[] = [
  { label: 'Dashboard', icon: 'dashboard.svg', href: '/dashboard' },
  { label: 'Impact', icon: 'impact.svg', href: '/impact' },
]

const adminMenuItems: MenuItem[] = [
  { label: 'Admin', icon: 'users.svg', href: '/admin' },
  { label: 'Map', icon: 'map.svg', href: '/admin/map' },
  { label: 'Units', icon: 'settings.svg', href: '/admin/units' },
]

export const Sidebar = ({ type }: SidebarProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const pathname = usePathname()
  const menuItems = type === 'admin' ? adminMenuItems : userMenuItems
  const backgroundColor = type === 'admin' ? '#63BAFF' : '#08263A'

  const toggleMenu = () => setIsOpen(!isOpen)
  const closeMenu = () => setIsOpen(false)

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/dashboard' || pathname?.startsWith('/units/')
    }
    if (href === '/admin') {
      return pathname === '/admin' && !pathname.startsWith('/admin/units') && !pathname.startsWith('/admin/map')
    }
    if (href === '/admin/map') {
      return pathname === '/admin/map'
    }
    if (href === '/admin/units') {
      return pathname === '/admin/units' || pathname?.startsWith('/admin/units/')
    }
    return pathname === href
  }

  return (
    <>
      <button
        onClick={toggleMenu}
        className="md:hidden fixed top-4 left-4 z-50 p-2 rounded-lg"
        style={{ backgroundColor, color: '#FFFFFF' }}
        aria-label="Toggle menu"
      >
        {isOpen ? <Close /> : <Menu />}
      </button>

      {isOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={closeMenu}
        />
      )}

      <div
        className={`fixed md:static top-0 left-0 h-full z-40 flex flex-col items-start w-[250px] transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
        style={{ backgroundColor, padding: '40px 28px', gap: '40px' }}
      >
        <div className="flex flex-col items-center px-4 py-0 gap-[10px] w-[194px] h-[40px] self-stretch">
          <div className="relative w-[74px] h-[40px]">
            <Image
              src={type === 'admin' ? '/logo-white.svg' : '/logo-color.svg'}
              alt="Wanda Logo"
              width={74}
              height={40}
              className="w-full h-full object-contain"
            />
          </div>
        </div>
        <div className="flex flex-col items-start p-0 gap-3 w-[194px] self-stretch flex-grow">
          {menuItems.map((item) => (
            <div key={item.href} onClick={closeMenu}>
              <SidebarMenuItem
                label={item.label}
                icon={item.icon}
                href={item.href}
                active={isActive(item.href)}
                type={type}
              />
            </div>
          ))}
        </div>
        <div className="w-[194px] self-stretch flex flex-col gap-3">
          <div
            className="w-full"
            style={{
              borderTop: '1px solid rgba(255, 255, 255, 0.2)',
            }}
          />
          <div onClick={closeMenu}>
            <LogoutButton type={type} />
          </div>
        </div>
      </div>
    </>
  )
}

