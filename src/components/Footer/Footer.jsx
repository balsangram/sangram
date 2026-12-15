import { useEffect, useRef } from 'react'
import { animate, createScope, stagger } from 'animejs'
import SocialLinks from '../SocialLinks/SocialLinks'
import styles from './Footer.module.css'

const SEA_SPARKLES = [
  { left: '8%', bottom: '34px', size: 4 },
  { left: '17%', bottom: '20px', size: 3 },
  { left: '26%', bottom: '42px', size: 4.5 },
  { left: '36%', bottom: '26px', size: 3.5 },
  { left: '47%', bottom: '38px', size: 4 },
  { left: '56%', bottom: '18px', size: 3 },
  { left: '65%', bottom: '44px', size: 4.5 },
  { left: '74%', bottom: '28px', size: 3.5 },
  { left: '83%', bottom: '36px', size: 4 },
  { left: '92%', bottom: '22px', size: 3 },
]

function buildWaveData(isRough) {
  if (isRough) {
    return {
      back: 'M0 56 Q180 28 360 56 T720 56 T1080 56 T1440 56',
      mid: 'M0 72 Q90 48 180 72 T360 72 T540 72 T720 72 T900 72 T1080 72 T1260 72 T1440 72',
      front:
        'M0 86 Q60 66 120 86 T240 86 T360 86 T480 86 T600 86 T720 86 T840 86 T960 86 T1080 86 T1200 86 T1320 86 T1440 86',
    }
  }

  return {
    back: 'M0 64 Q180 46 360 64 T720 64 T1080 64 T1440 64',
    mid: 'M0 78 Q90 62 180 78 T360 78 T540 78 T720 78 T900 78 T1080 78 T1260 78 T1440 78',
    front:
      'M0 90 Q60 77 120 90 T240 90 T360 90 T480 90 T600 90 T720 90 T840 90 T960 90 T1080 90 T1200 90 T1320 90 T1440 90',
  }
}

function FooterWater({ weatherEffect }) {
  const isRain = weatherEffect === 'rain'
  const isStorm = weatherEffect === 'storm'
  const paths = buildWaveData(isRain || isStorm)

  return (
    <div
      className={`${styles.skylineWrap} ${isRain ? styles.seaDanger : ''} ${isStorm ? styles.seaStorm : ''}`}
      aria-hidden="true"
    >
      <div className={`${styles.waveTrack} ${styles.waveTrackBack}`}>
        <svg
          data-anime="wave-swell-back"
          className={styles.waveSvg}
          viewBox="0 0 1440 128"
          preserveAspectRatio="none"
        >
          <path d={`${paths.back} V128 H0 Z`} className={styles.harborWaveBack} />
          <path d={paths.back} className={styles.waveFoamSoft} />
        </svg>
      </div>

      <div className={`${styles.waveTrack} ${styles.waveTrackMid}`}>
        <svg
          data-anime="wave-swell-mid"
          className={styles.waveSvg}
          viewBox="0 0 1440 128"
          preserveAspectRatio="none"
        >
          <path d={`${paths.mid} V128 H0 Z`} className={styles.harborWaveMid} />
          <path d={paths.mid} className={styles.waveFoamMid} />
        </svg>
      </div>

      <div className={styles.seaSparkleLayer}>
        {SEA_SPARKLES.map((dot, idx) => (
          <span
            key={`glint-${idx}`}
            data-anime="sea-glint"
            className={styles.seaGlint}
            style={{
              left: dot.left,
              bottom: dot.bottom,
              width: `${dot.size}px`,
              height: `${dot.size}px`,
            }}
          />
        ))}
      </div>

      <div className={`${styles.waveTrack} ${styles.waveTrackFront}`}>
        <svg
          data-anime="wave-swell-front"
          className={styles.waveSvg}
          viewBox="0 0 1440 128"
          preserveAspectRatio="none"
        >
          <path d={`${paths.front} V128 H0 Z`} className={styles.harborWave} />
          <path d={paths.front} className={styles.waveFoamFront} />
        </svg>
      </div>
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

    const scope = createScope({ root: footerRef }).add(() => {
      animate('[data-anime="wave-swell-back"]', {
        translateY: isStorm ? [-6, 5] : isRain ? [-4, 4] : [-2.5, 2.5],
        duration: isStorm ? 2200 : isRain ? 3100 : 4600,
        alternate: true,
        loop: true,
        ease: 'inOutSine',
      })

      animate('[data-anime="wave-swell-mid"]', {
        translateY: isStorm ? [5, -5] : isRain ? [3.5, -3.5] : [2.5, -2.5],
        duration: isStorm ? 1850 : isRain ? 2600 : 3900,
        alternate: true,
        loop: true,
        ease: 'inOutSine',
      })

      animate('[data-anime="wave-swell-front"]', {
        translateY: isStorm ? [-5, 6] : isRain ? [-3.5, 4] : [-2, 3],
        duration: isStorm ? 1600 : isRain ? 2300 : 3400,
        alternate: true,
        loop: true,
        ease: 'inOutSine',
      })

      animate('[data-anime="sea-glint"]', {
        translateY: isStorm ? [4, -14] : isRain ? [3, -10] : [2, -7],
        scale: [0.65, 1.35],
        opacity: [0.15, 0.88, 0.2],
        duration: isStorm ? 1800 : isRain ? 2300 : 3200,
        delay: stagger(280),
        alternate: true,
        loop: true,
        ease: 'inOutSine',
      })
    })

    return () => scope.revert()
  }, [weatherEffect])

  return (
    <footer ref={footerRef} className={styles.footer}>
      <FooterWater weatherEffect={weatherEffect} />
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
