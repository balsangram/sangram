import { useEffect, useMemo, useRef } from 'react'
import { animate, createScope, createTimeline, stagger } from 'animejs'
import styles from './FullScreenLoader.module.css'

function createClouds(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    top: `${8 + ((index * 15) % 68)}%`,
    scale: 0.6 + ((index % 5) * 0.16),
    duration: `${26 + (index % 10) * 3}s`,
    delay: `${-((index * 4) % 24)}s`,
    opacity: 0.45 + ((index % 4) * 0.12),
  }))
}

export default function FullScreenLoader({ onDone, duration = 2.2 }) {
  const overlayRef = useRef(null)
  const clouds = useMemo(() => createClouds(8), [])

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const rootNode = overlayRef.current
    if (!rootNode) return undefined

    if (reduceMotion) {
      const timer = setTimeout(() => onDone?.(), 350)
      return () => clearTimeout(timer)
    }

    const scope = createScope({ root: overlayRef }).add(() => {
      createTimeline()
        .add(rootNode, {
          opacity: [0, 1],
          duration: 320,
          ease: 'outQuad',
        })
        .add('[data-intro="speedline"]', {
          scaleX: [0, 1],
          opacity: [0, 0.75, 0],
          duration: 750,
          delay: stagger(60),
          ease: 'outExpo',
        }, 120)
        .add('[data-intro="ring"]', {
          scale: [0.2, 2.2],
          opacity: [0.85, 0],
          duration: 950,
          delay: stagger(140),
          ease: 'outExpo',
        }, 200)
        .add('[data-intro="title"]', {
          scale: [1.35, 1],
          translateY: [24, 0],
          opacity: [0, 1],
          duration: 620,
          ease: 'outBack(1.5)',
        }, 220)
        .add('[data-intro="sub"]', {
          translateY: [12, 0],
          opacity: [0, 1],
          duration: 480,
          ease: 'outExpo',
        }, 520)
        .add(rootNode, {
          opacity: [1, 0],
          scale: [1, 1.04],
          duration: 500,
          delay: duration * 1000,
          ease: 'inOutQuad',
          onComplete: () => onDone?.(),
        })

      animate('[data-intro="wave"]', {
        translateX: [-30, 30],
        duration: 1800,
        alternate: true,
        loop: true,
        ease: 'inOutSine',
      })
    })

    return () => scope.revert()
  }, [onDone, duration])

  return (
    <div ref={overlayRef} className={styles.overlay} aria-hidden="true">
      <div className={styles.sky}>
        {clouds.map((cloud) => (
          <span
            key={cloud.id}
            className={styles.cloud}
            style={{
              top: cloud.top,
              opacity: cloud.opacity,
              animationDuration: cloud.duration,
              animationDelay: cloud.delay,
              transform: `scale(${cloud.scale})`,
            }}
          />
        ))}
      </div>

      <div className={styles.speedLines}>
        <span data-intro="speedline" className={styles.speedLine} style={{ top: '26%' }} />
        <span data-intro="speedline" className={styles.speedLine} style={{ top: '42%' }} />
        <span data-intro="speedline" className={styles.speedLine} style={{ top: '58%' }} />
        <span data-intro="speedline" className={styles.speedLine} style={{ top: '72%' }} />
      </div>

      <div className={styles.center}>
        <span data-intro="ring" className={styles.shockRing} />
        <span data-intro="ring" className={`${styles.shockRing} ${styles.shockRingAlt}`} />
        <h1 data-intro="title" className={styles.title}>
          <span className={styles.glass}>SANGRAM</span>
        </h1>
        <p data-intro="sub" className={styles.subtitle}>
          SET SAIL · FULL STACK PORTFOLIO
        </p>
      </div>

      <svg
        data-intro="wave"
        className={styles.seaWave}
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
      >
        <path
          d="M0 64 Q180 24 360 64 T720 64 T1080 64 T1440 64 V120 H0 Z"
          className={styles.seaFill}
        />
      </svg>
    </div>
  )
}
