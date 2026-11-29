import { useEffect, useState } from 'react'

const DEFAULT_COORDS = {
  latitude: 20.2961,
  longitude: 85.8245,
  city: 'Bhubaneswar',
  countryCode: 'IN',
}

export const CITY_PRESETS = [
  { id: 'auto', name: 'My Location (Auto)', latitude: null, longitude: null, countryCode: '' },
  { id: 'bengaluru', name: 'Bengaluru, IN', latitude: 12.9716, longitude: 77.5946, countryCode: 'IN' },
  { id: 'bhubaneswar', name: 'Bhubaneswar, IN', latitude: 20.2961, longitude: 85.8245, countryCode: 'IN' },
  { id: 'mumbai', name: 'Mumbai, IN', latitude: 19.076, longitude: 72.8777, countryCode: 'IN' },
  { id: 'delhi', name: 'New Delhi, IN', latitude: 28.6139, longitude: 77.209, countryCode: 'IN' },
  { id: 'dubai', name: 'Dubai, AE', latitude: 25.2048, longitude: 55.2708, countryCode: 'AE' },
  { id: 'london', name: 'London, UK', latitude: 51.5074, longitude: -0.1278, countryCode: 'GB' },
  { id: 'paris', name: 'Paris, FR', latitude: 48.8566, longitude: 2.3522, countryCode: 'FR' },
  { id: 'new-york', name: 'New York, US', latitude: 40.7128, longitude: -74.006, countryCode: 'US' },
  { id: 'toronto', name: 'Toronto, CA', latitude: 43.6532, longitude: -79.3832, countryCode: 'CA' },
  { id: 'reykjavik', name: 'Reykjavik, IS', latitude: 64.1466, longitude: -21.9426, countryCode: 'IS' },
  { id: 'moscow', name: 'Moscow, RU', latitude: 55.7558, longitude: 37.6173, countryCode: 'RU' },
  { id: 'tokyo', name: 'Tokyo, JP', latitude: 35.6762, longitude: 139.6503, countryCode: 'JP' },
  { id: 'singapore', name: 'Singapore, SG', latitude: 1.3521, longitude: 103.8198, countryCode: 'SG' },
  { id: 'sydney', name: 'Sydney, AU', latitude: -33.8688, longitude: 151.2093, countryCode: 'AU' },
]

const STORM_CODES = new Set([95, 96, 99])
const RAIN_CODES = new Set([51, 53, 55, 61, 63, 65, 80, 81, 82])
const ICE_CODES = new Set([56, 57, 66, 67, 71, 73, 75, 77, 85, 86])
const CLEAR_CODES = new Set([0, 1])

function isIndianLocation(countryCode, timeZone) {
  if (countryCode && countryCode.toUpperCase() === 'IN') return true
  return timeZone === 'Asia/Kolkata' || timeZone === 'Asia/Calcutta'
}

function classifyWeather(code, temperature, isDay = true) {
  if (STORM_CODES.has(code)) {
    return { effect: 'storm', label: 'Storm' }
  }
  if (ICE_CODES.has(code)) {
    return { effect: 'ice', label: 'Ice & Snow' }
  }
  if (typeof temperature === 'number' && temperature <= 4 && !RAIN_CODES.has(code)) {
    return {
      effect: 'ice',
      label: temperature <= 0 ? 'Freezing Ice' : 'Cold & Icy',
    }
  }
  if (RAIN_CODES.has(code)) {
    return { effect: 'rain', label: 'Rain' }
  }
  if (!isDay && CLEAR_CODES.has(code)) {
    return { effect: 'cloudy', label: 'Clear Night' }
  }
  if (typeof temperature === 'number' && temperature >= 28 && isDay) {
    return {
      effect: 'sun',
      label: temperature >= 33 ? 'Hot Summer' : 'Warm Sun',
    }
  }
  if (isDay && (CLEAR_CODES.has(code) || (typeof temperature === 'number' && temperature >= 23))) {
    return { effect: 'sun', label: 'Sunny' }
  }
  if (code === 2 || code === 3) {
    return { effect: 'cloudy', label: 'Cloudy' }
  }
  if (code === 45 || code === 48) {
    return { effect: 'cloudy', label: 'Misty' }
  }
  return { effect: 'cloudy', label: isDay ? 'Clear' : 'Night' }
}

function getCurrentPosition(timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation unavailable'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })
      },
      (error) => reject(error),
      { timeout: timeoutMs, maximumAge: 600000 }
    )
  })
}

async function resolveCityInfo(latitude, longitude, signal) {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
      { signal }
    )
    if (!res.ok) return { city: 'Local Area', countryCode: '' }
    const data = await res.json()
    return {
      city: data.city || data.locality || data.principalSubdivision || 'Local Area',
      countryCode: data.countryCode || '',
    }
  } catch {
    return { city: 'Local Area', countryCode: '' }
  }
}

export async function searchWeatherCities(query, signal) {
  const trimmed = query.trim()
  if (trimmed.length < 2) return []

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=6&language=en&format=json`
  const res = await fetch(url, { signal })
  if (!res.ok) return []
  const data = await res.json()
  const seen = new Set()
  return (data.results || [])
    .map((item) => ({
      id: `custom-${item.id}`,
      name: [item.name, item.admin1, item.country_code].filter(Boolean).join(', '),
      shortName: item.name,
      countryCode: item.country_code || '',
      latitude: item.latitude,
      longitude: item.longitude,
    }))
    .filter((item) => {
      const key = item.name.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}

export default function useWeather() {
  const [selectedCity, setSelectedCity] = useState(null)
  const [weather, setWeather] = useState({
    status: 'loading',
    effect: 'cloudy',
    label: 'Loading...',
    temperature: null,
    city: DEFAULT_COORDS.city,
    countryCode: DEFAULT_COORDS.countryCode,
    isIndia: true,
    isDay: true,
    timeZone: undefined,
  })

  useEffect(() => {
    const controller = new AbortController()

    async function loadWeather() {
      let coords = DEFAULT_COORDS
      let resolvedName = null
      let resolvedCountry = ''
      let usedDefaultCity = true

      if (selectedCity && typeof selectedCity.latitude === 'number') {
        coords = {
          latitude: selectedCity.latitude,
          longitude: selectedCity.longitude,
        }
        resolvedName = selectedCity.shortName || selectedCity.name.split(',')[0]
        resolvedCountry = selectedCity.countryCode || ''
        usedDefaultCity = false
      } else {
        try {
          const pos = await getCurrentPosition()
          coords = pos
          usedDefaultCity = false
        } catch {
          // Fallback to default coordinates when geolocation is declined or unavailable
        }
      }

      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude}&longitude=${coords.longitude}&current=temperature_2m,weather_code,is_day&timezone=auto`
        const [weatherRes, geoInfo] = await Promise.all([
          fetch(url, { signal: controller.signal }),
          resolvedName
            ? Promise.resolve({ city: resolvedName, countryCode: resolvedCountry })
            : usedDefaultCity
              ? Promise.resolve({
                  city: DEFAULT_COORDS.city,
                  countryCode: DEFAULT_COORDS.countryCode,
                })
              : resolveCityInfo(coords.latitude, coords.longitude, controller.signal),
        ])

        if (!weatherRes.ok) {
          throw new Error(`Weather API error: ${weatherRes.status}`)
        }

        const data = await weatherRes.json()
        const current = data?.current
        const temperature =
          typeof current?.temperature_2m === 'number'
            ? Math.round(current.temperature_2m)
            : null
        const code = typeof current?.weather_code === 'number' ? current.weather_code : 0
        const isDay = current?.is_day !== 0
        const timeZone = data?.timezone || undefined
        const { effect, label } = classifyWeather(code, temperature, isDay)

        setWeather({
          status: 'ready',
          effect,
          label,
          temperature,
          city: geoInfo.city,
          countryCode: geoInfo.countryCode,
          isIndia: isIndianLocation(geoInfo.countryCode, timeZone),
          isDay,
          timeZone,
        })
      } catch (err) {
        if (err?.name === 'AbortError') return
        setWeather({
          status: 'error',
          effect: 'sun',
          label: 'Sunny',
          temperature: 29,
          city: resolvedName || DEFAULT_COORDS.city,
          countryCode: resolvedCountry || DEFAULT_COORDS.countryCode,
          isIndia: isIndianLocation(resolvedCountry || DEFAULT_COORDS.countryCode),
          isDay: true,
          timeZone: undefined,
        })
      }
    }

    loadWeather()
    const refreshTimer = setInterval(loadWeather, 15 * 60 * 1000)

    return () => {
      controller.abort()
      clearInterval(refreshTimer)
    }
  }, [selectedCity])

  const selectCity = (cityObj) => {
    if (!cityObj || cityObj.id === 'auto') {
      setSelectedCity(null)
      return
    }
    setSelectedCity(cityObj)
  }

  return {
    weather,
    selectedCity,
    selectCity,
  }
}
