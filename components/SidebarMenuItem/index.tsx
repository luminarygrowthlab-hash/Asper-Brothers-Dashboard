'use client'

import Link from 'next/link'
import Image from 'next/image'
import { SidebarType } from '../Sidebar'

interface SidebarMenuItemProps {
  label: string
  icon: string
  href: string
  active: boolean
  type: SidebarType
}

export const SidebarMenuItem = ({ label, icon, href, active, type }: SidebarMenuItemProps) => {
  const isAdmin = type === 'admin'

  const backgroundColor = active
    ? isAdmin
      ? '#FFFFFF'
      : '#5984A1'
    : 'transparent'

  const textColor = active
    ? isAdmin
      ? '#63BAFF'
      : '#FFFFFF'
    : '#FFFFFF'

  return (
    <Link
      href={href}
      className="flex flex-row items-center px-4 gap-2 w-[194px] h-9 rounded-lg no-underline"
      style={{
        backgroundColor,
      }}
    >
      <div className="relative w-[18px] h-[18px] flex items-center justify-center">
        {active && isAdmin ? (
          <Image
            src={`/icons/${icon}`}
            alt={label}
            width={18}
            height={18}
            className="w-full h-full object-contain"
            style={{
              filter: 'brightness(0) saturate(100%) invert(60%) sepia(100%) saturate(500%) hue-rotate(180deg)',
            }}
          />
        ) : (
          <Image
            src={`/icons/${icon}`}
            alt={label}
            width={18}
            height={18}
            className="w-full h-full object-contain"
            style={{
              filter: 'brightness(0) invert(1)',
            }}
          />
        )}
      </div>
      <span
        className="flex items-center font-roboto text-base leading-7 flex-grow"
        style={{
          color: textColor,
          fontWeight: active ? 700 : 400,
        }}
      >
        {label}
      </span>
    </Link>
  )
}

