"use client"

import { useEffect, useRef } from "react"
import L from "leaflet"

export interface LatLng {
  lat: number
  lng: number
}

const KERALA_CENTER: LatLng = { lat: 10.5276, lng: 76.2144 }

const MARKER_ICON = L.divIcon({
  html: `<div style="background:#dc2626;color:white;border-radius:50%;width:32px;height:32px;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 2px 8px rgba(0,0,0,0.3)">📍</div>`,
  className: "",
  iconSize: [32, 32],
  iconAnchor: [16, 32],
})

export default function VenueMapPicker({
  value,
  onChange,
  geofenceRadius = 0,
  onGeofenceRadiusChange,
}: {
  value?: LatLng | null
  onChange: (latlng: LatLng) => void
  geofenceRadius?: number
  onGeofenceRadiusChange?: (meters: number) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const circleRef = useRef<L.Circle | null>(null)
  const valueRef = useRef<LatLng | null | undefined>(value)

  // Keep a live copy so the marker/circle sync on external changes without
  // re-running the map init effect.
  valueRef.current = value

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: [KERALA_CENTER.lat, KERALA_CENTER.lng],
      zoom: 8,
      zoomControl: false,
      attributionControl: false,
    })

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "",
    }).addTo(map)

    const marker = L.marker([KERALA_CENTER.lat, KERALA_CENTER.lng], {
      icon: MARKER_ICON,
      draggable: true,
    }).addTo(map)

    const circle = L.circle([KERALA_CENTER.lat, KERALA_CENTER.lng], { radius: 0 }).addTo(map)

    marker.on("dragend", () => {
      const p = marker.getLatLng()
      onChange({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) })
    })

    map.on("click", (e: L.LeafletMouseEvent) => {
      const latlng = { lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }
      marker.setLatLng(latlng)
      onChange(latlng)
    })

    mapRef.current = map
    markerRef.current = marker
    circleRef.current = circle

    // Fix single-tile rendering when the container measured before final size.
    requestAnimationFrame(() => map.invalidateSize())

    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
      circleRef.current = null
    }
  }, [onChange])

  // Keep marker + circle + view in sync with the controlled value.
  useEffect(() => {
    const v = valueRef.current
    if (!v || !markerRef.current || !circleRef.current || !mapRef.current) return
    if (v.lat !== markerRef.current.getLatLng().lat || v.lng !== markerRef.current.getLatLng().lng) {
      markerRef.current.setLatLng([v.lat, v.lng])
    }
    if (circleRef.current.getRadius() !== geofenceRadius) {
      circleRef.current.setRadius(geofenceRadius || 0)
      circleRef.current.setLatLng([v.lat, v.lng])
    }
  }, [value, geofenceRadius])

  return (
    <div>
      <div ref={containerRef} className="h-72 w-full rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-700" />
      <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-neutral-500">
        {value ? (
          <span className="font-mono">
            Lat <span className="font-semibold text-neutral-800 dark:text-neutral-200">{value.lat.toFixed(6)}</span> &middot; Lng{" "}
            <span className="font-semibold text-neutral-800 dark:text-neutral-200">{value.lng.toFixed(6)}</span>
          </span>
        ) : (
          <span>Click the map to pin the venue location.</span>
        )}
        {onGeofenceRadiusChange && (
          <label className="flex items-center gap-2">
            Geofence radius
            <select
              value={geofenceRadius}
              onChange={(e) => onGeofenceRadiusChange(Number(e.target.value))}
              className="rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            >
              <option value={100}>100 m</option>
              <option value={250}>250 m</option>
              <option value={500}>500 m</option>
              <option value={1000}>1 km</option>
              <option value={2000}>2 km</option>
            </select>
          </label>
        )}
      </div>
    </div>
  )
}