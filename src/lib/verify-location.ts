export interface LocationVerificationResult {
  verified: boolean
  blockReason: string | null
  proximityMeters: number | null
  ipLatitude: number | null
  ipLongitude: number | null
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export async function verifyLocation(params: {
  latitude: number
  longitude: number
  accuracy: number
  spoofScore: number
  spoofReasons: string[]
  venueLatitude?: number | null
  venueLongitude?: number | null
  venueGeofenceRadius?: number | null
  ip: string
}): Promise<LocationVerificationResult> {
  const {
    latitude,
    longitude,
    accuracy,
    spoofScore,
    spoofReasons,
    venueLatitude,
    venueLongitude,
    venueGeofenceRadius,
    ip,
  } = params

  // Reject if spoofing detected on client
  if (spoofScore > 0) {
    return {
      verified: false,
      blockReason: `GPS spoofing detected: ${spoofReasons.join("; ")}. Please disable GPS spoofing and try again.`,
      proximityMeters: null,
      ipLatitude: null,
      ipLongitude: null,
    }
  }

  // Reject no-signal positions
  if (latitude === 0 && longitude === 0) {
    return {
      verified: false,
      blockReason: "No GPS signal. Ensure location is enabled and try again.",
      proximityMeters: null,
      ipLatitude: null,
      ipLongitude: null,
    }
  }

  // If venue coordinates are set, verify proximity
  if (venueLatitude != null && venueLongitude != null) {
    const distance = haversine(latitude, longitude, venueLatitude, venueLongitude)
    const radius = venueGeofenceRadius || 500

    if (distance > radius) {
      return {
        verified: false,
        blockReason: `You are ${Math.round(distance)}m from the venue (max ${radius}m allowed). Please check in from the venue.`,
        proximityMeters: Math.round(distance),
        ipLatitude: null,
        ipLongitude: null,
      }
    }

    return {
      verified: true,
      blockReason: null,
      proximityMeters: Math.round(distance),
      ipLatitude: null,
      ipLongitude: null,
    }
  }

  // No venue coords — check IP geolocation as fallback
  let ipLat: number | null = null
  let ipLon: number | null = null
  try {
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,lat,lon`, {
      signal: AbortSignal.timeout(3000),
    })
    const data = await res.json()
    if (data.status === "success") {
      ipLat = data.lat
      ipLon = data.lon
      const dist = haversine(latitude, longitude, ipLat!, ipLon!)
      if (dist > 500000) {
        return {
          verified: false,
          blockReason: `Your GPS location (${latitude.toFixed(4)},${longitude.toFixed(4)}) doesn't match your network location (IP: ${ipLat?.toFixed(2)},${ipLon?.toFixed(2)}). Please disable VPN/GPS spoofing.`,
          proximityMeters: Math.round(dist),
          ipLatitude: ipLat,
          ipLongitude: ipLon,
        }
      }
    }
  } catch {
    // IP geolocation failed — proceed with just client GPS
  }

  return {
    verified: true,
    blockReason: null,
    proximityMeters: null,
    ipLatitude: ipLat,
    ipLongitude: ipLon,
  }
}
