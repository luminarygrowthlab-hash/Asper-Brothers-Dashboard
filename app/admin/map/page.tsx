'use client'

import { MapView } from '@/components/MapView'

export default function AdminMapPage() {
  return (
    <div className="flex-1 min-h-0 bg-white overflow-hidden">
      <MapView isAdmin={true} />
    </div>
  )
}
