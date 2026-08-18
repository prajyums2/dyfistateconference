export interface GeoResult {
  latitude: number
  longitude: number
  accuracy: number
  altitude: number | null
  heading: number | null
  speed: number | null
  fixTimeMs: number
  sampleCount: number
  spoofScore: number
  spoofReasons: string[]
}

const MIN_REAL_ACCURACY = 3
const MAX_REAL_ACCURACY = 150
const MIN_FIX_TIME_MS = 300
const SAMPLE_INTERVAL_MS = 1200
const MAX_SAMPLES = 3

function getPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, options)
  )
}

export async function getEnhancedPosition(): Promise<GeoResult> {
  const startTime = Date.now()
  const spoofReasons: string[] = []

  const firstPos = await getPosition({ enableHighAccuracy: true, timeout: 10000, maximumAge: 0 })
  const fixTimeMs = Date.now() - startTime

  const accuracy = Math.round(firstPos.coords.accuracy)
  const latitude = firstPos.coords.latitude
  const longitude = firstPos.coords.longitude

  if (fixTimeMs < MIN_FIX_TIME_MS && fixTimeMs >= 0) {
    spoofReasons.push(`Fix too fast (${fixTimeMs}ms)`)
  }

  if (accuracy < MIN_REAL_ACCURACY) {
    spoofReasons.push(`Accuracy too perfect (${accuracy}m)`)
  }
  if (accuracy > MAX_REAL_ACCURACY) {
    spoofReasons.push(`Accuracy too poor (${accuracy}m)`)
  }

  await new Promise((r) => setTimeout(r, SAMPLE_INTERVAL_MS))

  let sampleCount = 1
  let coordinatesMatch = true
  for (let i = 0; i < MAX_SAMPLES - 1; i++) {
    try {
      const nextPos = await getPosition({ enableHighAccuracy: true, timeout: 8000, maximumAge: 0 })
      sampleCount++
      if (
        nextPos.coords.latitude !== latitude ||
        nextPos.coords.longitude !== longitude
      ) {
        coordinatesMatch = false
        break
      }
    } catch {
      break
    }
  }

  if (coordinatesMatch && sampleCount > 1) {
    spoofReasons.push(`Coordinates identical across ${sampleCount} samples`)
  }

  // No GPS signal — all zeros
  if (latitude === 0 && longitude === 0) {
    spoofReasons.push("No GPS signal")
  }

  return {
    latitude,
    longitude,
    accuracy,
    altitude: firstPos.coords.altitude,
    heading: firstPos.coords.heading,
    speed: firstPos.coords.speed,
    fixTimeMs,
    sampleCount,
    spoofScore: spoofReasons.length,
    spoofReasons,
  }
}
