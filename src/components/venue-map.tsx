"use client"

import { useEffect, useRef } from "react"
import L from "leaflet"

export default function VenueMap({
  latitude,
  longitude,
  label,
  geofenceRadius,
}: {
  latitude: number
  longitude: number
  label?: string
  geofenceRadius?: number
}) {
  const mapRef = useRef<HTMLDivElement>(null)
  const instanceRef = useRef<L.Map | null>(null)

  useEffect(() => {
    if (!mapRef.current || instanceRef.current) return

    const map = L.map(mapRef.current, {
      center: [latitude, longitude],
      zoom: 16,
      zoomControl: false,
      attributionControl: false,
      preferCanvas: false,
    })

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "",
    }).addTo(map)

    const icon = L.divIcon({
      html: `<div style="background:#dc2626;color:white;border-radius:50%;width:32px;height:32px;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 2px 8px rgba(0,0,0,0.3)">📍</div>`,
      className: "",
      iconSize: [32, 32],
      iconAnchor: [16, 32],
    })

    L.marker([latitude, longitude], { icon })
      .addTo(map)
      .bindPopup(label || "")

    if (geofenceRadius && geofenceRadius > 0) {
      L.circle([latitude, longitude], {
        radius: geofenceRadius,
        color: "#dc2626",
        fillColor: "#dc2626",
        fillOpacity: 0.08,
        weight: 1.5,
        dashArray: "4 4",
      }).addTo(map)
    }

    instanceRef.current = map

    requestAnimationFrame(() => map.invalidateSize())

    return () => {
      map.remove()
      instanceRef.current = null
    }
  }, [latitude, longitude, label, geofenceRadius])

  return <div ref={mapRef} className="w-full h-full rounded-xl" />
}
