import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import { AnchorUpIcon, BountyScrollIcon } from '../OnePieceIcons/OnePieceIcons'
import styles from './FloatingActions.module.css'

export default function FloatingActions() {
  const [showTop, setShowTop] = useState(false)
  const topBtnRef = useRef(null)

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 320)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!showTop || reduceMotion || !topBtnRef.current) return undefined

    const anim = animate(topBtnRef.current, {
      scale: [0.65, 1],
      translateY: [14, 0],
      opacity: [0, 1],
      duration: 360,
      ease: 'outBack(1.6)',
    })

    return () => anim.revert()
  }, [showTop])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className={styles.panel}>
      <a
        className={styles.iconBtn}
        href="/resume.pdf"
        download="Sangram-Bal-Resume.pdf"
        aria-label="Download resume PDF"
        title="Wanted Scroll · Download Resume"
      >
        <BountyScrollIcon size={19} />
      </a>

      {showTop ? (
        <button
          ref={topBtnRef}
          type="button"
          className={styles.iconBtn}
          aria-label="Scroll to top"
          title="Back to Top"
          onClick={scrollToTop}
        >
          <AnchorUpIcon size={19} />
        </button>
      ) : null}
    </div>
  )
}
