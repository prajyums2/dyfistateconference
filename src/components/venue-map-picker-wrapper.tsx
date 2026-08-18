"use client"

import dynamic from "next/dynamic"

const Inner = dynamic(() => import("@/components/venue-map-picker"), { ssr: false })

export default function VenueMapPickerWrapper(props: {
  latitude?: number | null
  longitude?: number | null
  radius?: number | null
  onPick: (lat: number, lng: number) => void
}) {
  const { latitude, longitude, radius, onPick } = props
  const hasCoords = latitude != null && longitude != null
  return (
    <Inner
      value={hasCoords ? { lat: Number(latitude), lng: Number(longitude) } : null}
      onChange={(latlng) => onPick(latlng.lat, latlng.lng)}
      geofenceRadius={radius || 0}
    />
  )
}