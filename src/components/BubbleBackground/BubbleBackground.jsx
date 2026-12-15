import { useEffect, useMemo, useRef } from 'react'
import { animate, createScope, createTimeline, stagger } from 'animejs'
import styles from './BubbleBackground.module.css'

const SKY_CLOUDS = [
  { id: 0, variant: 0, top: '5%', scale: 0.78, opacity: 0.42, duration: 78000, progress: 0.12 },
  { id: 1, variant: 1, top: '12%', scale: 0.95, opacity: 0.36, duration: 92000, progress: 0.46 },
  { id: 2, variant: 2, top: '8%', scale: 0.68, opacity: 0.4, duration: 68000, progress: 0.78 },
  { id: 3, variant: 1, top: '22%', scale: 0.85, opacity: 0.3, duration: 86000, progress: 0.28 },
  { id: 4, variant: 0, top: '28%', scale: 0.62, opacity: 0.32, duration: 74000, progress: 0.64 },
  { id: 5, variant: 2, top: '18%', scale: 0.74, opacity: 0.34, duration: 96000, progress: 0.9 },
]

function createRaindrops(count, isStorm) {
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    left: `${(index * 17 + (index % 5) * 3) % 100}%`,
    duration: isStorm
      ? `${0.95 + ((index % 6) * 0.1)}s`
      : `${1.45 + ((index % 7) * 0.14)}s`,
    delay: `${-((index * 0.45) % 4)}s`,
    height: isStorm ? `${22 + (index % 5) * 6}px` : `${15 + (index % 4) * 5}px`,
    opacity: isStorm ? 0.45 + ((index % 4) * 0.12) : 0.35 + ((index % 4) * 0.1),
  }))
}

function createIceParticles(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    left: `${(index * 19 + (index % 7) * 3) % 100}%`,
    size: `${7 + (index % 5) * 2.5}px`,
    duration: `${8.5 + (index % 6) * 1.8}s`,
    delay: `${-((index * 0.9) % 10)}s`,
    opacity: 0.65 + ((index % 4) * 0.09),
    isCrystal: index % 2 === 0,
  }))
}

function createStars(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    left: `${(index * 23 + (index % 7) * 5) % 98}%`,
    top: `${4 + ((index * 17) % 56)}%`,
    size: index % 4 === 0 ? 10 : index % 2 === 0 ? 6 : 3,
    isCross: index % 4 === 0,
    duration: `${2.2 + (index % 5) * 0.8}s`,
    delay: `${-((index * 0.6) % 4)}s`,
  }))
}

const CLOUD_SHAPES = [
  {
    shadow:
      'M24 84 H224 C236 84 244 74 242 62 C240 51 228 45 215 47 C210 25 188 12 162 17 C146 6 122 5 104 16 C84 12 64 22 58 40 C40 40 24 50 18 66 C13 76 17 84 24 84 Z',
    mid:
      'M28 77 H220 C230 77 236 69 234 59 C232 49 221 44 210 46 C206 27 186 15 162 19 C147 9 123 8 105 18 C87 14 67 24 61 41 C45 41 30 50 24 64 C20 72 22 77 28 77 Z',
    highlight:
      'M60 44 C69 26 89 17 107 21 C124 12 145 12 160 22 C180 18 197 29 202 46 C185 38 166 37 147 39 C133 30 112 30 96 38 C82 36 70 39 60 44 Z',
  },
  {
    shadow:
      'M18 82 H234 C248 82 254 72 250 60 C246 49 232 44 218 47 C212 32 194 24 176 28 C162 14 136 10 114 20 C94 16 74 26 68 42 C48 40 28 50 18 65 C12 74 12 82 18 82 Z',
    mid:
      'M22 76 H230 C242 76 246 68 242 58 C238 48 226 44 214 46 C208 34 192 26 176 30 C162 17 137 14 116 22 C97 19 77 28 71 43 C52 41 33 50 24 63 C18 71 18 76 22 76 Z',
    highlight:
      'M74 44 C82 28 100 21 118 24 C138 17 160 19 173 32 C188 28 202 35 208 46 C192 40 174 40 158 43 C142 33 122 33 105 40 C93 38 82 40 74 44 Z',
  },
  {
    shadow:
      'M30 82 H208 C222 82 228 72 224 61 C220 51 206 46 194 49 C188 30 166 18 142 22 C128 10 104 10 88 22 C70 20 54 32 50 48 C36 48 24 58 22 70 C20 77 24 82 30 82 Z',
    mid:
      'M34 76 H204 C216 76 220 68 216 59 C212 50 200 46 190 48 C184 32 164 21 142 24 C128 13 105 13 90 24 C74 22 58 33 54 48 C41 48 30 57 28 67 C26 73 29 76 34 76 Z',
    highlight:
      'M58 48 C64 33 78 24 94 26 C108 16 128 16 141 26 C160 23 176 33 182 47 C168 41 152 40 136 43 C122 34 104 34 90 42 C78 41 67 43 58 48 Z',
  },
]

function AnimeCloud({ variant = 0, className, style }) {
  const shape = CLOUD_SHAPES[variant % CLOUD_SHAPES.length]
  return (
    <svg className={className} style={style} viewBox="0 0 260 100" fill="none">
      <path d={shape.shadow} className={styles.cloudShadow} />
      <path d={shape.mid} className={styles.cloudMid} />
      <path d={shape.highlight} className={styles.cloudHighlight} />
    </svg>
  )
}

/* Sun Pirates / Nika Flame-Sun Emblem */
function SunPiratesOrb() {
  const flames = Array.from({ length: 10 }, (_, i) => i * 36)

  return (
    <svg className={styles.sunSvg} viewBox="0 0 220 220" fill="none">
      <g className={styles.sunFlames}>
        {flames.map((angle) => (
          <path
            key={angle}
            d="M110 10 C123 22 128 36 120 48 C132 42 138 30 132 18 C144 26 146 42 134 54 L106 54 C96 42 98 22 110 10 Z"
            transform={`rotate(${angle} 110 110)`}
            className={styles.sunFlameFill}
          />
        ))}
        <circle cx="110" cy="110" r="64" className={styles.sunRingOuter} />
      </g>
      <circle cx="110" cy="110" r="56" className={styles.sunGapRing} />
      <circle cx="110" cy="110" r="49" className={styles.sunInnerCore} />
    </svg>
  )
}

/* Full Moon with Celestial Halo */
function KozukiMoonOrb() {
  return (
    <svg className={styles.moonSvg} viewBox="0 0 200 200" fill="none">
      <circle cx="100" cy="100" r="64" className={styles.moonOuterRing} />
      <circle cx="100" cy="100" r="46" className={styles.moonDisc} />
      <circle cx="84" cy="88" r="9" className={styles.moonCrater} />
      <circle cx="118" cy="114" r="6" className={styles.moonCrater} />
      <circle cx="112" cy="80" r="4" className={styles.moonCrater} />
    </svg>
  )
}

/* Enel Raijin Thunder Drums Ring (Storm) */
function EnelThunderDrums() {
  const angles = [-54, -18, 18, 54]

  return (
    <svg
      data-anime="enel-drums"
      className={styles.enelDrums}
      viewBox="0 0 260 220"
      fill="none"
    >
      <path d="M54 166 A92 92 0 0 1 206 166" className={styles.enelArc} />
      {angles.map((angle) => {
        const rad = ((angle - 90) * Math.PI) / 180
        const cx = 130 + 92 * Math.cos(rad)
        const cy = 152 + 92 * Math.sin(rad)
        return (
          <g key={angle} transform={`translate(${cx}, ${cy})`}>
            <circle r="15" className={styles.drumCircle} />
            <path
              d="M0 -7 C4 -7 7 -3 5 1 C3 5 -2 7 -5 4 C-3 3 -1 1 -1 -2 C-1 -4 -3 -5 0 -7 Z"
              className={styles.tomoeMark}
            />
          </g>
        )
      })}
    </svg>
  )
}

/* Nami Clima-Tact Rain Tempo Orb */
function NamiRainTempo() {
  return (
    <svg
      data-anime="rain-tempo"
      className={styles.rainTempo}
      viewBox="0 0 160 120"
      fill="none"
    >
      <circle cx="80" cy="56" r="28" className={styles.tempoBubble} />
      <path
        d="M52 62 C52 46 66 36 80 38 C96 36 108 48 106 64 C96 70 62 70 52 62 Z"
        className={styles.tempoCloud}
      />
      <path d="M36 74 Q80 94 124 74" className={styles.tempoRing} />
    </svg>
  )
}

/* Dragon Manga Wind Spiral Gust */
function WindSpiral({ className, style }) {
  return (
    <svg
      data-anime="wind-spiral"
      className={className}
      style={style}
      viewBox="0 0 220 64"
      fill="none"
    >
      <path
        d="M8 42 H148 C172 42 184 26 172 14 C162 4 146 10 146 23 C146 31 156 34 162 27"
        className={styles.windPath}
      />
      <path
        d="M34 52 H120 C134 52 142 44 136 36"
        className={styles.windPathSub}
      />
    </svg>
  )
}

export default function BubbleBackground({ effect = 'cloudy', theme = 'day' }) {
  const stageRef = useRef(null)
  const raindrops = useMemo(
    () => createRaindrops(effect === 'storm' ? 75 : 48, effect === 'storm'),
    [effect]
  )
  const iceParticles = useMemo(() => createIceParticles(44), [])
  const stars = useMemo(() => createStars(40), [])

  const isSun = effect === 'sun'
  const isRain = effect === 'rain'
  const isStorm = effect === 'storm'
  const isIce = effect === 'ice' || effect === 'snow'

  const isEvening = theme === 'evening'
  const isNight = theme === 'night'

  const showSun = !isNight && (isSun || isEvening) && !isRain && !isStorm && !isIce
  const showMoon = isNight && !isStorm

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const stageNode = stageRef.current
    if (reduceMotion || !stageNode) return undefined

    let rafId = 0
    const updateParallax = () => {
      rafId = 0
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0
      const skyFade = Math.min(1, Math.max(0, window.scrollY / 220))
      stageNode.style.setProperty('--scroll-p', ratio.toFixed(4))
      stageNode.style.setProperty('--sky-fade', skyFade.toFixed(4))
    }

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax)
      }
    }

    updateParallax()
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const stageNode = stageRef.current
    if (reduceMotion || !stageNode) return undefined

    let scope = null

    const runSkyAnimations = () => {
      scope?.revert()
      const viewWidth = stageNode.clientWidth || window.innerWidth || 1200

      // Clear static fallback left offsets so numeric translateX drifts cleanly across full sky
      stageNode.querySelectorAll('[data-anime="cloud-drift"]').forEach((el) => {
        el.style.left = '0px'
      })

      scope = createScope({ root: stageRef }).add(() => {
        SKY_CLOUDS.forEach((cloud) => {
          const dur = isStorm ? Math.round(cloud.duration * 0.65) : cloud.duration
          const drift = animate(`[data-cloud-id="${cloud.id}"]`, {
            translateX: [-280, viewWidth + 280],
            duration: dur,
            loop: true,
            ease: 'linear',
          })
          drift.seek(Math.round(dur * cloud.progress))
        })

        animate('[data-anime="cloud-bob"]', {
          translateY: [-5, 5],
          duration: 9500,
          delay: stagger(700),
          alternate: true,
          loop: true,
          ease: 'inOutSine',
        })

        if (showSun) {
          createTimeline()
            .add('[data-anime="sun"]', {
              scale: [0.65, 1],
              opacity: [0, 1],
              duration: 1250,
              ease: 'outElastic(1, 0.72)',
            })
            .add('[data-anime="flare"]', {
              translateX: [-8, 12],
              translateY: [6, -10],
              scale: [0.85, 1.15],
              duration: 6200,
              alternate: true,
              loop: true,
              ease: 'inOutSine',
            })

          animate('[data-anime="sun-rotate"]', {
            rotate: [0, 360],
            duration: 90000,
            loop: true,
            ease: 'linear',
          })
        }

        if (showMoon) {
          animate('[data-anime="moon"]', {
            scale: [0.75, 1],
            opacity: [0, 1],
            duration: 900,
            ease: 'outBack(1.4)',
          })

          animate('[data-anime="cross-star"]', {
            rotate: [-25, 25],
            scale: [0.75, 1.25],
            duration: 2800,
            delay: stagger(140, { from: 'center' }),
            alternate: true,
            loop: true,
            ease: 'inOutSine',
          })
        }

        if (isRain) {
          animate('[data-anime="rain-tempo"]', {
            translateY: [-6, 6],
            scale: [0.95, 1.04],
            duration: 2800,
            alternate: true,
            loop: true,
            ease: 'inOutSine',
          })
        }

        if (isStorm) {
          animate('[data-anime="enel-drums"]', {
            scale: [0.96, 1.04],
            opacity: [0.45, 0.88],
            duration: 1800,
            alternate: true,
            loop: true,
            ease: 'inOutSine',
          })

          createTimeline({ loop: true, defaults: { duration: 110 } })
            .add('[data-anime="bolt"]', { opacity: [0, 1] }, 1800)
            .add('[data-anime="flash"]', { opacity: [0, 0.5] }, '<')
            .add('[data-anime="bolt"]', { opacity: [1, 0.15] })
            .add('[data-anime="flash"]', { opacity: [0.5, 0.1] }, '<')
            .add('[data-anime="bolt"]', { opacity: [0.15, 1] })
            .add('[data-anime="flash"]', { opacity: [0.1, 0.62] }, '<')
            .add('[data-anime="bolt"]', { opacity: [1, 0], duration: 380 })
            .add('[data-anime="flash"]', { opacity: [0.62, 0], duration: 420 }, '<')
            .add('[data-anime="bolt"]', { opacity: 0, duration: 2400 })
        }

        animate('[data-anime="wind-spiral"]', {
          translateX: [-240, viewWidth + 240],
          opacity: [0, 0.55, 0],
          duration: isStorm ? 14000 : 24000,
          delay: stagger(6500),
          loop: true,
          ease: 'inOutSine',
        })
      })
    }

    runSkyAnimations()
    window.addEventListener('resize', runSkyAnimations, { passive: true })

    return () => {
      window.removeEventListener('resize', runSkyAnimations)
      scope?.revert()
    }
  }, [showSun, showMoon, isRain, isStorm, isNight, effect, theme])

  const stageClass = [
    styles.stage,
    isEvening ? styles.stageEvening : '',
    isNight ? styles.stageNight : '',
    isSun && !isNight ? styles.stageSun : '',
    isRain ? styles.stageRain : '',
    isStorm ? styles.stageStorm : '',
    isIce ? styles.stageIce : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div ref={stageRef} className={stageClass} aria-hidden="true">
      <div className={styles.parallaxSky}>
        <div className={`${styles.blob} ${styles.blobOne}`} />
        <div className={`${styles.blob} ${styles.blobTwo}`} />
        <div className={`${styles.blob} ${styles.blobThree}`} />

        {isNight ? (
          <div className={styles.starField}>
            {stars.map((star) =>
              star.isCross ? (
                <svg
                  key={star.id}
                  data-anime="cross-star"
                  className={styles.crossStar}
                  viewBox="0 0 24 24"
                  style={{
                    left: star.left,
                    top: star.top,
                    width: `${star.size}px`,
                    height: `${star.size}px`,
                    animationDuration: star.duration,
                    animationDelay: star.delay,
                  }}
                >
                  <path
                    d="M12 0 L14.5 9.5 L24 12 L14.5 14.5 L12 24 L9.5 14.5 L0 12 L9.5 9.5 Z"
                    fill="currentColor"
                  />
                </svg>
              ) : (
                <span
                  key={star.id}
                  className={styles.star}
                  style={{
                    left: star.left,
                    top: star.top,
                    width: `${star.size}px`,
                    height: `${star.size}px`,
                    animationDuration: star.duration,
                    animationDelay: star.delay,
                  }}
                />
              )
            )}
            <span className={styles.shootingStar} />
            <span className={`${styles.shootingStar} ${styles.shootingStarTwo}`} />
          </div>
        ) : null}

        {showSun ? (
          <div className={styles.sunScrollFade}>
            <div className={`${styles.sunBeams} ${isEvening ? styles.sunBeamsEvening : ''}`} />
            <div
              data-anime="sun"
              className={`${styles.sunRig} ${isEvening ? styles.sunEvening : ''}`}
            >
              <div className={styles.sunGlow} />
              <div data-anime="sun-rotate" className={styles.sunRotateWrap}>
                <SunPiratesOrb />
              </div>
              <div data-anime="flare" className={styles.lensFlare} />
            </div>
          </div>
        ) : null}

        {showMoon ? (
          <div data-anime="moon" className={styles.moonRig}>
            <div className={styles.moonGlow} />
            <KozukiMoonOrb />
          </div>
        ) : null}

        {isRain ? <NamiRainTempo /> : null}
        {isStorm ? <EnelThunderDrums /> : null}
      </div>

      {SKY_CLOUDS.map((cloud) => (
        <div
          key={cloud.id}
          data-anime="cloud-drift"
          data-cloud-id={cloud.id}
          className={styles.cloudWrap}
          style={{
            top: cloud.top,
            left: `${Math.round(cloud.progress * 82)}%`,
            opacity:
              isSun && !isNight
                ? cloud.opacity * 0.72
                : isStorm
                  ? Math.min(cloud.opacity * 1.55, 0.72)
                  : isNight
                    ? cloud.opacity * 0.8
                    : cloud.opacity,
          }}
        >
          <div data-anime="cloud-bob">
            <AnimeCloud
              variant={cloud.variant}
              className={`${styles.cloud} ${
                isStorm ? styles.cloudStorm : isRain ? styles.cloudRain : isIce ? styles.cloudIce : ''
              }`}
              style={{ ['--scale']: cloud.scale }}
            />
          </div>
        </div>
      ))}

      {(isRain || isStorm) ? (
        <div className={`${styles.rainLayer} ${isStorm ? styles.rainStorm : ''}`}>
          {raindrops.map((drop) => (
            <span
              key={drop.id}
              className={styles.raindrop}
              style={{
                left: drop.left,
                height: drop.height,
                opacity: drop.opacity,
                animationDuration: drop.duration,
                animationDelay: drop.delay,
              }}
            />
          ))}
        </div>
      ) : null}

      {isStorm ? (
        <>
          <div data-anime="flash" className={styles.lightningFlash} />
          <svg
            data-anime="bolt"
            className={`${styles.bolt} ${styles.boltOne}`}
            viewBox="0 0 80 140"
            fill="none"
          >
            <path
              d="M46 0 L18 58 H38 L24 140 L68 50 H44 L58 0 Z"
              className={styles.boltFill}
            />
          </svg>
          <svg
            data-anime="bolt"
            className={`${styles.bolt} ${styles.boltTwo}`}
            viewBox="0 0 80 140"
            fill="none"
          >
            <path
              d="M42 0 L14 54 H34 L20 132 L64 46 H40 L52 0 Z"
              className={styles.boltFill}
            />
          </svg>
        </>
      ) : null}

      {isIce ? (
        <div className={styles.iceLayer}>
          {iceParticles.map((item) => (
            <span
              key={item.id}
              className={item.isCrystal ? styles.iceCrystal : styles.iceFlake}
              style={{
                left: item.left,
                width: item.size,
                height: item.size,
                opacity: item.opacity,
                animationDuration: item.duration,
                animationDelay: item.delay,
              }}
            />
          ))}
        </div>
      ) : null}

      <div className={styles.windLayer}>
        <WindSpiral className={styles.windSpiral} style={{ top: '20%' }} />
        <WindSpiral className={styles.windSpiral} style={{ top: '48%' }} />
      </div>
    </div>
  )
}
