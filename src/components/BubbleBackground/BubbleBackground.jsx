import { useEffect, useMemo, useRef } from 'react'
import { animate, createScope, createTimeline, stagger } from 'animejs'
import styles from './BubbleBackground.module.css'

function createClouds(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    top: `${5 + ((index * 11) % 62)}%`,
    scale: 0.6 + ((index % 5) * 0.18),
    duration: `${36 + (index % 8) * 5}s`,
    delay: `${-((index * 6) % 34)}s`,
    opacity: 0.72 + ((index % 3) * 0.1),
  }))
}

function createRaindrops(count, isStorm) {
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    left: `${(index * 17 + (index % 5) * 3) % 100}%`,
    duration: isStorm
      ? `${0.46 + ((index % 6) * 0.06)}s`
      : `${0.72 + ((index % 7) * 0.08)}s`,
    delay: `${-((index * 0.23) % 2.4)}s`,
    height: isStorm ? `${22 + (index % 5) * 6}px` : `${15 + (index % 4) * 5}px`,
    opacity: isStorm ? 0.45 + ((index % 4) * 0.12) : 0.35 + ((index % 4) * 0.1),
  }))
}

function createIceParticles(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    left: `${(index * 19 + (index % 7) * 3) % 100}%`,
    size: `${7 + (index % 5) * 2.5}px`,
    duration: `${4.5 + (index % 6) * 1.1}s`,
    delay: `${-((index * 0.55) % 6)}s`,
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

function AnimeCloud({ className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 240 100" fill="none">
      <path
        d="M28 84 H212 C226 84 234 74 232 62 C230 50 218 44 206 46 C202 24 182 10 158 14 C144 4 122 2 104 12 C86 8 66 18 60 36 C42 36 26 48 22 64 C16 74 20 84 28 84 Z"
        className={styles.cloudShadow}
      />
      <path
        d="M32 76 H208 C220 76 226 68 224 58 C222 48 212 43 202 45 C198 25 180 12 158 16 C144 6 122 5 104 14 C88 10 68 20 62 37 C46 37 32 47 28 62 C24 70 26 76 32 76 Z"
        className={styles.cloudMid}
      />
      <path
        d="M58 42 C66 23 86 13 104 17 C122 8 143 9 157 19 C178 15 194 27 198 46 C182 38 165 36 146 38 C132 28 112 28 96 36 C82 34 68 37 58 42 Z"
        className={styles.cloudHighlight}
      />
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
      <path
        d="M54 166 A92 92 0 0 1 206 166"
        className={styles.enelArc}
      />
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
      <path
        d="M36 74 Q80 94 124 74"
        className={styles.tempoRing}
      />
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
  const clouds = useMemo(() => createClouds(8), [])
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
      stageNode.style.setProperty('--scroll-p', ratio.toFixed(4))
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
    if (reduceMotion || !stageRef.current) return undefined

    const scope = createScope({ root: stageRef }).add(() => {
      animate('[data-anime="cloud"]', {
        translateY: [-8, 8],
        duration: 4200,
        delay: stagger(320),
        alternate: true,
        loop: true,
        ease: 'inOutSine',
      })

      if (showSun) {
        createTimeline()
          .add('[data-anime="sun"]', {
            scale: [0.65, 1],
            opacity: [0, 1],
            duration: 950,
            ease: 'outElastic(1, 0.72)',
          })
          .add('[data-anime="flare"]', {
            translateX: [-8, 12],
            translateY: [6, -10],
            scale: [0.85, 1.15],
            duration: 3600,
            alternate: true,
            loop: true,
            ease: 'inOutSine',
          })

        animate('[data-anime="sun-rotate"]', {
          rotate: [0, 360],
          duration: 48000,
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
        translateX: ['-24vw', '122vw'],
        opacity: [0, 0.78, 0],
        duration: isStorm ? 2400 : 4800,
        delay: stagger(1400),
        loop: true,
        ease: 'inOutQuad',
      })
    })

    return () => scope.revert()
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
          <>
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
          </>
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

      {clouds.map((cloud) => (
        <div
          key={cloud.id}
          data-anime="cloud"
          className={styles.cloudWrap}
          style={{
            top: cloud.top,
            opacity:
              isSun && !isNight
                ? cloud.opacity * 0.72
                : isStorm
                  ? Math.min(cloud.opacity * 1.1, 0.92)
                  : isNight
                    ? cloud.opacity * 0.6
                    : cloud.opacity,
            animationDuration: isStorm ? `${parseInt(cloud.duration, 10) * 0.6}s` : cloud.duration,
            animationDelay: cloud.delay,
          }}
        >
          <AnimeCloud
            className={`${styles.cloud} ${
              isStorm ? styles.cloudStorm : isRain ? styles.cloudRain : isIce ? styles.cloudIce : ''
            }`}
            style={{ ['--scale']: cloud.scale }}
          />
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
        <WindSpiral className={styles.windSpiral} style={{ top: '22%' }} />
        <WindSpiral className={styles.windSpiral} style={{ top: '50%' }} />
        <WindSpiral className={styles.windSpiral} style={{ top: '76%' }} />
      </div>
    </div>
  )
}
