import { useEffect, useState } from 'react'

function getHourInTimeZone(date, timeZone) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone || undefined,
      hour: 'numeric',
      hourCycle: 'h23',
    }).formatToParts(date)
    const hourStr = parts.find((part) => part.type === 'hour')?.value
    const parsed = Number(hourStr)
    if (!Number.isNaN(parsed)) return parsed % 24
  } catch {
    // Fallback to browser local hour if timezone string is invalid
  }
  return date.getHours()
}

function getTimePhase(date, timeZone) {
  const hour = getHourInTimeZone(date, timeZone)

  if (hour >= 5 && hour < 12) {
    return { theme: 'day', phaseLabel: 'Morning' }
  }
  if (hour >= 12 && hour < 17) {
    return { theme: 'day', phaseLabel: 'Afternoon' }
  }
  if (hour >= 17 && hour < 20) {
    return { theme: 'evening', phaseLabel: 'Evening' }
  }
  return { theme: 'night', phaseLabel: 'Night' }
}

export default function useTimeTheme(timeZone) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  const { theme, phaseLabel } = getTimePhase(now, timeZone)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  return {
    now,
    timeZone,
    theme,
    phaseLabel,
  }
}
