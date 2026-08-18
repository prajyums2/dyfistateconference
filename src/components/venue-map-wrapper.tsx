"use client"

import dynamic from "next/dynamic"

const VenueMapInner = dynamic(() => import("@/components/venue-map"), { ssr: false })

export default function VenueMapWrapper(props: {
  latitude: number
  longitude: number
  label?: string
  geofenceRadius?: number
}) {
  return <VenueMapInner {...props} />
}
