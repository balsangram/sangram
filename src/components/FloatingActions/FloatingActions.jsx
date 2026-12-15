import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import { Check, Copy, Download } from 'lucide-react'
import { AnchorUpIcon, BountyScrollIcon } from '../OnePieceIcons/OnePieceIcons'
import styles from './FloatingActions.module.css'

export default function FloatingActions() {
  const [showTop, setShowTop] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const panelRef = useRef(null)
  const topBtnRef = useRef(null)
  const copyTimerRef = useRef(null)

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 320)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onPointerDown = (event) => {
      if (!panelRef.current?.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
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
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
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

  const handleCopyUrl = async () => {
    const resumeUrl = `${window.location.origin}/resume.pdf`
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(resumeUrl)
      } else {
        const input = document.createElement('input')
        input.value = resumeUrl
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        input.remove()
      }
      setCopied(true)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className={styles.panel} ref={panelRef}>
      <div className={styles.group}>
        <button
          type="button"
          className={`${styles.iconBtn} ${menuOpen ? styles.active : ''}`}
          aria-label="Resume options"
          aria-expanded={menuOpen}
          title="Resume · Download or Copy URL"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <BountyScrollIcon size={19} />
        </button>

        {menuOpen ? (
          <div className={styles.resumeCard} role="dialog" aria-label="Resume options">
            <div className={styles.cardHeader}>
              <span className={styles.wantedLabel}>WANTED</span>
              <span className={styles.subLabel}>RESUME SCROLL</span>
            </div>

            <a
              className={styles.actionRow}
              href="/resume.pdf"
              download="Sangram-Bal-Resume.pdf"
              onClick={() => setMenuOpen(false)}
            >
              <span className={styles.actionIcon} aria-hidden="true">
                <Download size={15} />
              </span>
              <span className={styles.actionText}>
                <strong>Download Resume</strong>
                <small>Save PDF file</small>
              </span>
            </a>

            <button type="button" className={styles.actionRow} onClick={handleCopyUrl}>
              <span
                className={`${styles.actionIcon} ${copied ? styles.actionIconDone : ''}`}
                aria-hidden="true"
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
              </span>
              <span className={styles.actionText}>
                <strong>{copied ? 'URL Copied!' : 'Copy Resume URL'}</strong>
                <small>{copied ? 'Ready to paste & share' : '/resume.pdf link'}</small>
              </span>
            </button>
          </div>
        ) : null}
      </div>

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
