import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { animate, stagger } from 'animejs'
import {
  ChevronDown,
  MapPin,
  Minus,
  Moon,
  Plus,
  Search,
  Sun,
  Sunset,
  Type,
  X,
} from 'lucide-react'
import AppLauncher from '../AppLauncher/AppLauncher'
import CompressCard from '../CompressCard/CompressCard'
import GameCard from '../GameCard/GameCard'
import {
  AokijiIceIcon,
  ClimaRainIcon,
  CrossedHammersIcon,
  EnelDrumIcon,
  GamePadIcon,
  LogPoseIcon,
  SkyCloudIcon,
  StrawHatIcon,
  SunPiratesIcon,
} from '../OnePieceIcons/OnePieceIcons'
import { CITY_PRESETS, searchWeatherCities } from '../../hooks/useWeather'
import {
  applyColorEffect,
  DEFAULT_COLOR_ID,
  getStoredColorId,
} from '../../utils/colorEffects'
import {
  applyFont,
  applyFontScale,
  DEFAULT_FONT_ID,
  DEFAULT_FONT_SCALE,
  FONTS,
  FONT_SCALE_STEP,
  getStoredFontId,
  getStoredFontScale,
  MAX_FONT_SCALE,
  MIN_FONT_SCALE,
} from '../../utils/typography'
import styles from './TypographyControls.module.css'

const WEATHER_ICONS = {
  sun: SunPiratesIcon,
  rain: ClimaRainIcon,
  storm: EnelDrumIcon,
  ice: AokijiIceIcon,
  snow: AokijiIceIcon,
  cloudy: SkyCloudIcon,
}

const THEME_ICONS = {
  day: Sun,
  evening: Sunset,
  night: Moon,
}

function formatZonedTime(date, timeZone) {
  const parts = new Intl.DateTimeFormat(undefined, {
    timeZone: timeZone || undefined,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZoneName: 'short',
  }).formatToParts(date)

  const getPart = (type) => parts.find((part) => part.type === type)?.value || ''
  return {
    hour: getPart('hour'),
    minute: getPart('minute'),
    second: getPart('second'),
    dayPeriod: getPart('dayPeriod'),
    timeZoneName: getPart('timeZoneName'),
    formattedDate: date.toLocaleDateString(undefined, {
      timeZone: timeZone || undefined,
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
  }
}

function CityDropdown({ weatherState }) {
  const { weather, selectedCity, selectCity } = weatherState
  const [query, setQuery] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [apiResults, setApiResults] = useState([])
  const [searching, setSearching] = useState(false)
  const comboRef = useRef(null)
  const listRef = useRef(null)
  const listboxId = useId()

  useEffect(() => {
    const onScroll = () => setHasTopBtn(window.scrollY > 320)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onPointerDown = (event) => {
      if (!comboRef.current?.contains(event.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setApiResults([])
      setSearching(false)
      return undefined
    }

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const items = await searchWeatherCities(trimmed, controller.signal)
        setApiResults(items)
      } catch (err) {
        if (err?.name !== 'AbortError') setApiResults([])
      } finally {
        setSearching(false)
      }
    }, 280)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const trimmedQuery = query.trim().toLowerCase()
  const dropdownItems =
    trimmedQuery.length >= 2
      ? apiResults
      : CITY_PRESETS.filter(
          (city) => !trimmedQuery || city.name.toLowerCase().includes(trimmedQuery)
        )

  const activeCityLabel = selectedCity?.name || `${weather.city} (Auto)`

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0
    }
  }, [query, dropdownOpen, apiResults])

  const handleSelectCity = (cityObj) => {
    selectCity(cityObj)
    setQuery('')
    setApiResults([])
    setDropdownOpen(false)
  }

  return (
    <div className={styles.combobox} ref={comboRef}>
      <div className={styles.searchWrap}>
        <Search size={13} strokeWidth={2} className={styles.searchIcon} aria-hidden="true" />
        <input
          type="text"
          role="combobox"
          aria-expanded={dropdownOpen}
          aria-controls={listboxId}
          aria-label="Search or select city"
          className={styles.cityInput}
          placeholder={activeCityLabel}
          value={query}
          onFocus={() => setDropdownOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setDropdownOpen(true)
          }}
        />
        <button
          type="button"
          className={styles.chevronBtn}
          aria-label={dropdownOpen ? 'Close city list' : 'Open city list'}
          onClick={() => setDropdownOpen((open) => !open)}
        >
          <ChevronDown
            size={14}
            strokeWidth={2}
            className={dropdownOpen ? styles.chevronOpen : ''}
          />
        </button>
      </div>

      {dropdownOpen ? (
        <ul
          ref={listRef}
          id={listboxId}
          className={styles.dropdownList}
          role="listbox"
          aria-label="Cities"
        >
          {searching ? (
            <li className={styles.dropdownStatus}>Searching cities...</li>
          ) : dropdownItems.length > 0 ? (
            dropdownItems.map((item) => {
              const isSelected =
                (item.id === 'auto' && !selectedCity) || selectedCity?.id === item.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`${styles.dropdownOption} ${isSelected ? styles.dropdownSelected : ''}`}
                    onClick={() => handleSelectCity(item)}
                  >
                    {item.name}
                  </button>
                </li>
              )
            })
          ) : (
            <li className={styles.dropdownStatus}>No matching city found</li>
          )}
        </ul>
      ) : null}
    </div>
  )
}

function WantedHeader({ subtitle }) {
  return (
    <div className={styles.wantedTop}>
      <div className={styles.wantedTitleRow}>
        <span className={styles.wantedRule} aria-hidden="true" />
        <span className={styles.wantedBanner}>WANTED</span>
        <span className={styles.wantedRule} aria-hidden="true" />
      </div>
      <span className={styles.wantedSubBanner}>{subtitle}</span>
    </div>
  )
}

function WantedBountyDivider({ label }) {
  return (
    <div className={styles.bountyDivider} aria-hidden="true">
      <span className={styles.bountyRule} />
      <span className={styles.bountyText}>{label}</span>
      <span className={styles.bountyRule} />
    </div>
  )
}

function TimePopup({ timeState, weatherState }) {
  const now = timeState?.now || new Date()
  const theme = timeState?.theme || 'day'
  const phaseLabel = timeState?.phaseLabel || 'Day'
  const ThemeIcon = THEME_ICONS[theme] || Sun
  const cityName = weatherState?.weather?.city

  const { hour, minute, second, dayPeriod, timeZoneName, formattedDate } = formatZonedTime(
    now,
    timeState?.timeZone
  )

  return (
    <div className={styles.popup} role="dialog" aria-label="Time and city selector">
      <WantedHeader subtitle="LOG POSE · GRAND LINE" />

      <div className={styles.wantedFrame}>
        <div className={styles.popupHeader}>
          <span className={styles.popupLabel}>
            <span className={styles.liveDot} aria-hidden="true" />
            <ThemeIcon size={13} strokeWidth={2.2} className={styles.accentIcon} aria-hidden="true" />
            <span>{phaseLabel}</span>
          </span>
          {timeZoneName ? <span className={styles.badge}>{timeZoneName}</span> : null}
        </div>

        <div className={styles.clockStage}>
          <div className={styles.clockDetails}>
            <time dateTime={now.toISOString()} className={styles.clockReadout}>
              <span className={styles.clockMain}>
                {hour}:{minute}
              </span>
              <span className={styles.clockSeconds}>:{second}</span>
              {dayPeriod ? <span className={styles.clockPeriod}>{dayPeriod}</span> : null}
            </time>

            <p className={styles.popupSub}>
              {cityName ? `${cityName} · ` : ''}
              {formattedDate}
            </p>
          </div>

          <span className={styles.dialOrb} aria-hidden="true">
            <LogPoseIcon size={24} className={styles.dialIcon} />
          </span>
        </div>
      </div>

      <WantedBountyDivider label="DEAD OR ALIVE" />

      {weatherState ? <CityDropdown weatherState={weatherState} /> : null}
    </div>
  )
}

function WeatherPopup({ weatherState, timeState }) {
  const { weather } = weatherState
  const Icon = WEATHER_ICONS[weather.effect] || SkyCloudIcon
  const theme = timeState?.theme || 'day'
  const phaseLabel = timeState?.phaseLabel || 'Day'
  const ThemeIcon = THEME_ICONS[theme] || Sun
  const now = timeState?.now || new Date()
  const { hour, minute, dayPeriod } = formatZonedTime(now, weather.timeZone)

  return (
    <div className={styles.popup} role="dialog" aria-label="Weather and city selector">
      <WantedHeader subtitle="CLIMA-TACT · WEATHER" />

      <div className={styles.wantedFrame}>
        <div className={styles.popupHeader}>
          <span className={styles.popupLabel}>
            <MapPin size={13} strokeWidth={2.2} className={styles.accentIcon} aria-hidden="true" />
            <span>{weather.city}</span>
          </span>
          <span className={styles.badge}>
            <ThemeIcon size={11} strokeWidth={2.2} aria-hidden="true" />
            <span>{phaseLabel}</span>
          </span>
        </div>

        <div className={styles.weatherRow}>
          <span className={styles.weatherIconBox} aria-hidden="true">
            <Icon size={25} strokeWidth={2} />
          </span>
          <div className={styles.weatherInfo}>
            <span className={styles.weatherTemp}>
              {weather.temperature !== null ? `${weather.temperature}°C` : '--°C'}
            </span>
            <span className={styles.popupSub}>
              {weather.label} · {hour}:{minute} {dayPeriod}
            </span>
          </div>
        </div>
      </div>

      <WantedBountyDivider label="GRAND LINE FORECAST" />

      <CityDropdown weatherState={weatherState} />
    </div>
  )
}

export default function TypographyControls({ timeState, weatherState }) {
  const [fontId, setFontId] = useState(DEFAULT_FONT_ID)
  const [scale, setScale] = useState(DEFAULT_FONT_SCALE)
  const [colorId, setColorId] = useState(DEFAULT_COLOR_ID)
  const [openMenu, setOpenMenu] = useState(null)
  const [mobileRailOpen, setMobileRailOpen] = useState(false)
  const [hasTopBtn, setHasTopBtn] = useState(false)
  const [launcherOpen, setLauncherOpen] = useState(false)
  const [compressOpen, setCompressOpen] = useState(false)
  const [gameOpen, setGameOpen] = useState(false)
  const panelRef = useRef(null)
  const railRef = useRef(null)

  const closeLauncher = useCallback(() => setLauncherOpen(false), [])
  const closeCompress = useCallback(() => setCompressOpen(false), [])
  const closeGame = useCallback(() => setGameOpen(false), [])

  useEffect(() => {
    const nextFont = applyFont(getStoredFontId())
    const nextScale = applyFontScale(getStoredFontScale())
    const nextColor = applyColorEffect(getStoredColorId())
    setFontId(nextFont)
    setScale(nextScale)
    setColorId(nextColor)
  }, [])

  const selectColor = (id) => {
    setColorId(applyColorEffect(id))
  }

  useEffect(() => {
    const onScroll = () => setHasTopBtn(window.scrollY > 320)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onPointerDown = (event) => {
      if (!panelRef.current?.contains(event.target)) {
        setOpenMenu(null)
        setMobileRailOpen(false)
      }
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpenMenu(null)
        setMobileRailOpen(false)
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpenMenu(null)
        setMobileRailOpen(false)
        setCompressOpen(false)
        setGameOpen(false)
        setLauncherOpen((value) => !value)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  useEffect(() => {
    const railNode = railRef.current
    if (!railNode) return undefined

    const clearInline = () => {
      Array.from(railNode.children).forEach((child) => {
        child.style.opacity = ''
        child.style.transform = ''
      })
    }

    const mq = window.matchMedia('(max-width: 640px)')
    const onMqChange = () => {
      if (!mq.matches) clearInline()
    }
    mq.addEventListener('change', onMqChange)

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (mq.matches && mobileRailOpen && !reduceMotion) {
      const items = Array.from(railNode.children)
      animate(items, {
        opacity: [0, 1],
        translateX: [22, 0],
        scale: [0.65, 1],
        duration: 360,
        delay: stagger(38, { from: 'last' }),
        ease: 'outBack(1.45)',
      })
    }

    return () => mq.removeEventListener('change', onMqChange)
  }, [mobileRailOpen])

  const toggleMenu = (menuName) => {
    setOpenMenu((current) => (current === menuName ? null : menuName))
  }

  const selectFont = (id) => {
    setFontId(applyFont(id))
    setOpenMenu(null)
  }

  const bumpScale = (delta) => {
    setScale((current) => applyFontScale(current + delta))
  }

  const WeatherIcon = WEATHER_ICONS[weatherState?.weather?.effect] || SkyCloudIcon

  return (
    <div
      className={`${styles.panel} ${hasTopBtn ? styles.panelRaised : ''}`}
      ref={panelRef}
    >
      <div
        ref={railRef}
        className={`${styles.railItems} ${mobileRailOpen ? styles.railOpen : ''}`}
      >
        <div className={styles.group}>
        <button
          type="button"
          className={`${styles.iconBtn} ${openMenu === 'font' ? styles.active : ''}`}
          aria-label="Change font"
          aria-expanded={openMenu === 'font'}
          title="Change font"
          onClick={() => toggleMenu('font')}
        >
          <Type size={18} strokeWidth={2} />
        </button>

        {openMenu === 'font' ? (
          <ul className={styles.menu} role="listbox" aria-label="Font options">
            {FONTS.map((font) => (
              <li key={font.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={fontId === font.id}
                  className={`${styles.option} ${fontId === font.id ? styles.selected : ''}`}
                  style={{ fontFamily: font.value }}
                  onClick={() => selectFont(font.id)}
                >
                  {font.label}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <button
        type="button"
        className={styles.iconBtn}
        aria-label="Increase font size"
        title="Increase font size"
        disabled={scale >= MAX_FONT_SCALE}
        onClick={() => bumpScale(FONT_SCALE_STEP)}
      >
        <Plus size={18} strokeWidth={2} />
      </button>

      <button
        type="button"
        className={styles.iconBtn}
        aria-label="Decrease font size"
        title="Decrease font size"
        disabled={scale <= MIN_FONT_SCALE}
        onClick={() => bumpScale(-FONT_SCALE_STEP)}
      >
        <Minus size={18} strokeWidth={2} />
      </button>

      {timeState ? (
        <div className={styles.group}>
          <button
            type="button"
            className={`${styles.iconBtn} ${openMenu === 'time' ? styles.active : ''}`}
            aria-label="Show time and city selector"
            aria-expanded={openMenu === 'time'}
            title="Log Pose · Time & City"
            onClick={() => toggleMenu('time')}
          >
            <LogPoseIcon size={19} />
          </button>

          {openMenu === 'time' ? (
            <TimePopup timeState={timeState} weatherState={weatherState} />
          ) : null}
        </div>
      ) : null}

      {weatherState ? (
        <div className={styles.group}>
          <button
            type="button"
            className={`${styles.iconBtn} ${openMenu === 'weather' ? styles.active : ''}`}
            aria-label="Show weather and city selector"
            aria-expanded={openMenu === 'weather'}
            title="Weather & City"
            onClick={() => toggleMenu('weather')}
          >
            <WeatherIcon size={18} strokeWidth={2} />
          </button>

          {openMenu === 'weather' ? (
            <WeatherPopup weatherState={weatherState} timeState={timeState} />
          ) : null}
        </div>
      ) : null}

      <button
        type="button"
        className={`${styles.iconBtn} ${compressOpen ? styles.active : ''}`}
        aria-label="Open file and image compressor"
        aria-expanded={compressOpen}
        title="Settings · Compress Image or File"
        onClick={() => {
          setOpenMenu(null)
          setGameOpen(false)
          setMobileRailOpen(false)
          setCompressOpen((value) => !value)
        }}
      >
        <CrossedHammersIcon size={19} />
      </button>

      <button
        type="button"
        className={`${styles.iconBtn} ${gameOpen ? styles.active : ''}`}
        aria-label="Open mini-games"
        aria-expanded={gameOpen}
        title="Grand Line Arcade · Mini-Games"
        onClick={() => {
          setOpenMenu(null)
          setCompressOpen(false)
          setMobileRailOpen(false)
          setGameOpen((value) => !value)
        }}
      >
        <GamePadIcon size={19} />
      </button>
      </div>

      <button
        type="button"
        className={`${styles.iconBtn} ${styles.mobileToggleBtn} ${mobileRailOpen ? styles.active : ''}`}
        aria-label={mobileRailOpen ? 'Close quick tools' : 'Open quick tools'}
        aria-expanded={mobileRailOpen}
        title="Quick Tools"
        onClick={() => {
          if (mobileRailOpen) setOpenMenu(null)
          setMobileRailOpen((open) => !open)
        }}
      >
        {mobileRailOpen ? <X size={18} strokeWidth={2.2} /> : <StrawHatIcon size={19} />}
      </button>

      <AppLauncher
        open={launcherOpen}
        onClose={closeLauncher}
        colorId={colorId}
        onSelectColor={selectColor}
      />

      <CompressCard open={compressOpen} onClose={closeCompress} />

      <GameCard open={gameOpen} onClose={closeGame} />
    </div>
  )
}
