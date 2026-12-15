import { useEffect, useRef } from 'react'
import { animate, createScope, createTimeline, stagger } from 'animejs'
import SocialLinks from '../SocialLinks/SocialLinks'
import styles from './Footer.module.css'

const ANIME_BIRDS = [
  { x: 265, y: 20, scale: 0.85 },
  { x: 288, y: 28, scale: 0.65 },
  { x: 840, y: 16, scale: 0.8 },
  { x: 1065, y: 24, scale: 0.68 },
]

const ANIME_FIREFLIES = [
  { cx: 145, cy: 38, r: 2 },
  { cx: 430, cy: 28, r: 1.8 },
  { cx: 618, cy: 22, r: 2.2 },
  { cx: 735, cy: 34, r: 1.8 },
  { cx: 960, cy: 24, r: 2 },
  { cx: 1185, cy: 36, r: 1.9 },
  { cx: 1310, cy: 26, r: 2.1 },
]

const CRUISING_FLEET = [
  {
    id: 'sunny-brig',
    variant: 'sunny',
    layer: 'front',
    direction: 'ltr',
    duration: 58000,
    progress: 0.62,
    bottom: '5px',
    width: 96,
    height: 68,
    staticLeft: '72%',
  },
  {
    id: 'marine-cruiser',
    variant: 'marine',
    layer: 'back',
    direction: 'rtl',
    duration: 68000,
    progress: 0.28,
    bottom: '14px',
    width: 76,
    height: 54,
    staticLeft: '58%',
  },
  {
    id: 'red-sloop',
    variant: 'crimson',
    layer: 'back',
    direction: 'ltr',
    duration: 78000,
    progress: 0.18,
    bottom: '16px',
    width: 68,
    height: 48,
    staticLeft: '16%',
  },
]

const VARIANT_CLASSES = {
  merry: {
    hull: styles.shipHull,
    sail: styles.shipSail,
    flag: styles.shipFlag,
    figurehead: true,
    stripe: true,
  },
  rival: {
    hull: styles.rivalHull,
    sail: styles.rivalSail,
    flag: styles.rivalFlag,
    flip: true,
  },
  sunny: {
    hull: styles.sunnyHull,
    sail: styles.shipSail,
    flag: styles.sunnyFlag,
    figurehead: true,
    stripe: true,
  },
  marine: {
    hull: styles.marineHull,
    sail: styles.marineSail,
    flag: styles.marineFlag,
    flip: true,
  },
  crimson: {
    hull: styles.crimsonHull,
    sail: styles.crimsonSail,
    flag: styles.shipFlag,
  },
}

function FleetShip({
  variant = 'merry',
  glideId,
  rockId,
  flashId,
  isStorm = false,
  className = '',
  style,
}) {
  const theme = VARIANT_CLASSES[variant] || VARIANT_CLASSES.merry
  const flipTransform = theme.flip ? 'scale(-1, 1) translate(-130, 0)' : undefined

  return (
    <div data-anime={glideId} className={`${styles.shipTrack} ${className}`.trim()} style={style}>
      <svg
        data-anime={rockId}
        className={styles.shipSvg}
        viewBox="0 0 130 92"
        fill="none"
      >
        <g transform={flipTransform}>
          <path
            d="M14 54 L28 52 L34 62 H94 L106 50 C114 44 120 46 118 54 C116 62 104 68 96 76 H26 L14 64 Z"
            className={theme.hull}
          />
          {theme.figurehead ? (
            <circle cx="113" cy="49" r="5" className={styles.shipFigurehead} />
          ) : null}
          <path d="M24 66 H98" className={styles.shipTrim} />
          <path
            d="M24 54 L62 16 L108 50 M40 62 L62 32 L88 62"
            className={styles.shipRigging}
          />

          <g data-anime={isStorm ? 'mast-break' : undefined} style={{ transformOrigin: '62px 62px' }}>
            <line x1="62" y1="62" x2="62" y2="10" className={styles.shipMast} />
            <line x1="38" y1="24" x2="86" y2="24" className={styles.shipMast} />
            <line x1="34" y1="40" x2="90" y2="40" className={styles.shipMast} />
            <rect x="57" y="14" width="10" height="5" className={theme.hull} />
            <path
              d="M40 24 Q62 33 84 24 L81 37 Q62 41 43 37 Z"
              className={theme.sail}
            />
            <path
              d="M36 40 Q62 50 88 40 L84 56 Q62 61 40 56 Z"
              className={theme.sail}
            />
            {theme.stripe ? (
              <path d="M40 49 Q62 54 84 49" className={styles.shipSailStripe} />
            ) : null}
            <path
              data-anime="ship-flag"
              d="M62 10 L82 14 L62 19 Z"
              className={theme.flag}
              style={{ transformOrigin: '62px 14px' }}
            />
          </g>

          {flashId ? (
            <circle data-anime={flashId} cx="104" cy="60" r="7" className={styles.cannonFlash} />
          ) : null}
        </g>
      </svg>
    </div>
  )
}

function FooterSea({ weatherEffect }) {
  const isRain = weatherEffect === 'rain'
  const isStorm = weatherEffect === 'storm'
  const isCalm = !isRain && !isStorm

  return (
    <div
      className={`${styles.skylineWrap} ${isRain ? styles.seaDanger : ''} ${isStorm ? styles.seaStorm : ''}`}
      aria-hidden="true"
    >
      <svg
        className={styles.skyline}
        viewBox="0 0 1440 112"
        preserveAspectRatio="xMidYMax slice"
      >
        <g className={styles.birdGroup}>
          {ANIME_BIRDS.map((bird, idx) => (
            <path
              key={`bird-${idx}`}
              data-anime="bird"
              d={`M${bird.x} ${bird.y} Q${bird.x + 6 * bird.scale} ${bird.y - 6 * bird.scale} ${bird.x + 12 * bird.scale} ${bird.y} Q${bird.x + 18 * bird.scale} ${bird.y - 6 * bird.scale} ${bird.x + 24 * bird.scale} ${bird.y}`}
              className={styles.bird}
            />
          ))}
        </g>

        <g className={styles.fireflyGroup}>
          {ANIME_FIREFLIES.map((dot, idx) => (
            <circle
              key={`firefly-${idx}`}
              data-anime="firefly"
              cx={dot.cx}
              cy={dot.cy}
              r={dot.r}
              className={styles.firefly}
            />
          ))}
        </g>

        <path
          data-anime="harbor-wave-back"
          d={
            isRain || isStorm
              ? 'M-80 86 Q-10 64 60 86 T200 86 T340 86 T480 86 T620 86 T760 86 T900 86 T1040 86 T1180 86 T1320 86 T1460 86 T1600 86 V116 H-80 Z'
              : 'M-60 90 Q30 81 120 90 T300 90 T480 90 T660 90 T840 90 T1020 90 T1200 90 T1380 90 T1560 90 V116 H-60 Z'
          }
          className={styles.harborWaveBack}
        />
      </svg>

      {CRUISING_FLEET.filter((ship) => ship.layer === 'back').map((ship) => (
        <FleetShip
          key={ship.id}
          variant={ship.variant}
          glideId={`fleet-${ship.id}`}
          rockId={`fleet-rock-${ship.id}`}
          className={styles.distantShip}
          style={{
            bottom: ship.bottom,
            width: `${ship.width}px`,
            height: `${ship.height}px`,
            left: ship.staticLeft,
          }}
        />
      ))}

      <FleetShip
        variant="merry"
        glideId="ship-one"
        rockId="ship-one-rock"
        flashId="flash-one"
        isStorm={isStorm}
        style={{ left: '30%' }}
      />

      {isCalm ? (
        <FleetShip
          variant="rival"
          glideId="ship-two"
          rockId="ship-two-rock"
          flashId="flash-two"
          style={{ left: '54%' }}
        />
      ) : null}

      {CRUISING_FLEET.filter((ship) => ship.layer === 'front').map((ship) => (
        <FleetShip
          key={ship.id}
          variant={ship.variant}
          glideId={`fleet-${ship.id}`}
          rockId={`fleet-rock-${ship.id}`}
          style={{
            bottom: ship.bottom,
            width: `${ship.width}px`,
            height: `${ship.height}px`,
            left: ship.staticLeft,
          }}
        />
      ))}

      {isCalm ? (
        <>
          <span data-anime="shot-one" className={styles.cannonball} />
          <span data-anime="shot-two" className={styles.cannonball} />
          <span data-anime="boom-mid" className={styles.impactBurst} />
        </>
      ) : null}

      {isStorm ? (
        <>
          <svg
            data-anime="storm-bolt"
            className={styles.stormBolt}
            viewBox="0 0 60 110"
            fill="none"
          >
            <path d="M36 0 L14 48 H30 L18 110 L52 40 H34 L46 0 Z" className={styles.stormBoltFill} />
          </svg>
          <span data-anime="storm-boom" className={styles.impactBurst} />
        </>
      ) : null}

      <svg
        className={`${styles.skyline} ${styles.waveFrontOverlay}`}
        viewBox="0 0 1440 112"
        preserveAspectRatio="xMidYMax slice"
      >
        <path
          data-anime="harbor-wave"
          d={
            isRain || isStorm
              ? 'M-80 92 Q0 70 80 92 T240 92 T400 92 T560 92 T720 92 T880 92 T1040 92 T1200 92 T1360 92 T1520 92 V116 H-80 Z'
              : 'M-60 96 Q50 88 140 96 T320 96 T500 96 T680 96 T860 96 T1040 96 T1220 96 T1400 96 T1580 96 V116 H-60 Z'
          }
          className={styles.harborWave}
        />
      </svg>
    </div>
  )
}

export default function Footer({ weatherEffect = 'cloudy' }) {
  const year = new Date().getFullYear()
  const footerRef = useRef(null)

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const rootNode = footerRef.current
    if (reduceMotion || !rootNode) return undefined

    const isRain = weatherEffect === 'rain'
    const isStorm = weatherEffect === 'storm'

    let scope = null

    const startFleet = () => {
      scope?.revert()
      const w = rootNode.clientWidth || window.innerWidth || 1200

      // Reset left to 0px so pure pixel translateX spans the full footer cleanly
      const tracks = rootNode.querySelectorAll('[data-anime^="ship-"], [data-anime^="fleet-"]')
      tracks.forEach((el) => {
        if (el.classList.contains(styles.shipTrack)) {
          el.style.left = '0px'
        }
      })

      scope = createScope({ root: footerRef }).add(() => {
        animate('[data-anime="ship-flag"]', {
          scaleX: [0.84, 1.1],
          duration: isRain || isStorm ? 1400 : 2400,
          alternate: true,
          loop: true,
          ease: 'inOutSine',
        })

        animate('[data-anime="harbor-wave-back"]', {
          translateX: isStorm ? [45, -45] : isRain ? [34, -34] : [22, -22],
          translateY: isStorm ? [-4, 3] : isRain ? [-2.5, 2.5] : [0, 0],
          duration: isStorm ? 2800 : isRain ? 4200 : 11000,
          alternate: true,
          loop: true,
          ease: 'inOutSine',
        })

        animate('[data-anime="harbor-wave"]', {
          translateX: isStorm ? [-48, 48] : isRain ? [-38, 38] : [-24, 24],
          translateY: isStorm ? [4, -4] : isRain ? [2.5, -2.5] : [0, 0],
          duration: isStorm ? 2400 : isRain ? 3600 : 9500,
          alternate: true,
          loop: true,
          ease: 'inOutSine',
        })

        animate('[data-anime="bird"]', {
          translateX: [-12, 18],
          translateY: [4, -7],
          duration: 9000,
          delay: stagger(650),
          alternate: true,
          loop: true,
          ease: 'inOutSine',
        })

        animate('[data-anime="firefly"]', {
          translateX: [-8, 10],
          translateY: [6, -14],
          scale: [0.7, 1.35],
          duration: 6800,
          delay: stagger(450),
          alternate: true,
          loop: true,
          ease: 'inOutSine',
        })

        CRUISING_FLEET.forEach((ship, index) => {
          const fromX = ship.direction === 'rtl' ? w + 130 : -130
          const toX = ship.direction === 'rtl' ? -130 : w + 130
          const speedScale = isStorm ? 0.78 : isRain ? 0.88 : 1
          const dur = Math.round(ship.duration * speedScale)

          const sail = animate(`[data-anime="fleet-${ship.id}"]`, {
            translateX: [fromX, toX],
            duration: dur,
            loop: true,
            ease: 'linear',
          })
          sail.seek(Math.round(dur * ship.progress))

          animate(`[data-anime="fleet-rock-${ship.id}"]`, {
            rotate: isStorm ? [-9, 10] : isRain ? [-6, 7] : [-2, 2],
            translateY: isStorm ? [-4, 4] : isRain ? [-3, 3] : [-1.8, 1.8],
            duration: isStorm ? 2400 + index * 280 : isRain ? 3200 + index * 280 : 4800 + index * 420,
            alternate: true,
            loop: true,
            ease: 'inOutSine',
          })
        })

        if (isStorm) {
          const strikeX = Math.round(w * 0.44)
          createTimeline({ loop: true })
            .add('[data-anime="ship-one"]', {
              translateX: [-130, strikeX],
              translateY: [0, -5, 3, -4, 0],
              opacity: [1, 1],
              duration: 9500,
              ease: 'outSine',
            })
            .add('[data-anime="ship-one-rock"]', {
              rotate: [-8, 10, -9, 12],
              duration: 9000,
              ease: 'inOutSine',
            }, '<')
            .add('[data-anime="storm-bolt"]', {
              opacity: [0, 1, 0.25, 1, 0],
              duration: 900,
            }, '-=350')
            .add('[data-anime="storm-boom"]', {
              scale: [0.2, 2.2],
              opacity: [0.95, 0],
              duration: 1100,
              ease: 'outExpo',
            }, '-=550')
            .add('[data-anime="mast-break"]', {
              rotate: [0, 42],
              translateY: [0, 14],
              duration: 1600,
              ease: 'inBack(1.3)',
            }, '-=650')
            .add('[data-anime="ship-one-rock"]', {
              rotate: [12, -26],
              duration: 2600,
              ease: 'inQuad',
            }, '<')
            .add('[data-anime="ship-one"]', {
              translateY: [0, 62],
              opacity: [1, 0],
              duration: 2800,
              ease: 'inQuad',
            }, '-=1900')
            .add('[data-anime="mast-break"]', {
              rotate: 0,
              translateY: 0,
              duration: 50,
            }, '+=1200')
        } else if (isRain) {
          const rainSail = animate('[data-anime="ship-one"]', {
            translateX: [-130, w + 130],
            duration: 38000,
            loop: true,
            ease: 'linear',
          })
          rainSail.seek(9500)

          animate('[data-anime="ship-one-rock"]', {
            rotate: [-7, 8],
            translateY: [-5, 5],
            duration: 2800,
            alternate: true,
            loop: true,
            ease: 'inOutSine',
          })
        } else {
          const p1Meet = Math.round(w * 0.3)
          const p2Meet = Math.round(w * 0.56)
          const shot1From = Math.round(w * 0.37)
          const shot2From = Math.round(w * 0.57)

          const battleTl = createTimeline({ loop: true })
            .add('[data-anime="ship-one"]', {
              translateX: [-130, p1Meet],
              opacity: [1, 1],
              duration: 14000,
              ease: 'outSine',
            })
            .add('[data-anime="ship-two"]', {
              translateX: [w + 130, p2Meet],
              opacity: [1, 1],
              duration: 14000,
              ease: 'outSine',
            }, '<')
            .add('[data-anime="flash-one"]', {
              scale: [0.4, 1.5],
              opacity: [1, 0],
              duration: 480,
            })
            .add('[data-anime="shot-one"]', {
              translateX: [shot1From, shot2From],
              translateY: [0, -18, 2],
              opacity: [1, 1, 0],
              duration: 1600,
              ease: 'linear',
            }, '<')
            .add('[data-anime="ship-two-rock"]', {
              rotate: [0, 8, -4, 0],
              duration: 900,
            }, '-=280')
            .add('[data-anime="boom-mid"]', {
              translateX: [shot2From, shot2From],
              scale: [0.3, 1.8],
              opacity: [0.95, 0],
              duration: 950,
              ease: 'outExpo',
            }, '<')
            .add('[data-anime="flash-two"]', {
              scale: [0.4, 1.5],
              opacity: [1, 0],
              duration: 480,
            }, '+=500')
            .add('[data-anime="shot-two"]', {
              translateX: [shot2From, shot1From],
              translateY: [0, -18, 2],
              opacity: [1, 1, 0],
              duration: 1600,
              ease: 'linear',
            }, '<')
            .add('[data-anime="ship-one-rock"]', {
              rotate: [0, -8, 4, 0],
              duration: 900,
            }, '-=280')
            .add('[data-anime="boom-mid"]', {
              translateX: [shot1From, shot1From],
              scale: [0.3, 1.8],
              opacity: [0.95, 0],
              duration: 950,
              ease: 'outExpo',
            }, '<')
            .add('[data-anime="ship-one"]', {
              translateX: [p1Meet, w + 140],
              duration: 16000,
              ease: 'inSine',
            }, '+=900')
            .add('[data-anime="ship-two"]', {
              translateX: [p2Meet, -140],
              duration: 16000,
              ease: 'inSine',
            }, '<')

          battleTl.seek(7000)

          animate('[data-anime="ship-one-rock"]', {
            rotate: [-2, 2],
            translateY: [-2, 2],
            duration: 4600,
            alternate: true,
            loop: true,
            ease: 'inOutSine',
          })

          animate('[data-anime="ship-two-rock"]', {
            rotate: [2, -2],
            translateY: [2, -2],
            duration: 4800,
            alternate: true,
            loop: true,
            ease: 'inOutSine',
          })
        }
      })
    }

    startFleet()
    window.addEventListener('resize', startFleet, { passive: true })

    return () => {
      window.removeEventListener('resize', startFleet)
      scope?.revert()
    }
  }, [weatherEffect])

  return (
    <footer ref={footerRef} className={styles.footer}>
      <FooterSea weatherEffect={weatherEffect} />
      <div className={`container ${styles.inner}`}>
        <div className={styles.brand}>
          <p className={styles.logo}>Sangram Bal</p>
          <p className={styles.tag}>Full Stack MERN Developer</p>
        </div>
        <SocialLinks />
        <p className={styles.copy}>© {year} Sangram Bal. Crafted with precision.</p>
      </div>
    </footer>
  )
}
