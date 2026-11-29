import { useEffect, useState } from 'react'
import Button from '../Button/Button'
import { navLinks } from '../../utils/data'
import styles from './Navbar.module.css'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [progress, setProgress] = useState(0)
  const [activeHref, setActiveHref] = useState('')

  useEffect(() => {
    let rafId = 0

    const updateOnScroll = () => {
      rafId = 0
      const scrollY = window.scrollY
      setScrolled(scrollY > 16)

      const maxScroll = document.documentElement.scrollHeight - window.innerHeight
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0
      setProgress(ratio)

      const offset = 140
      let current = ''
      for (const link of navLinks) {
        const section = document.querySelector(link.href)
        if (section && section.getBoundingClientRect().top <= offset) {
          current = link.href
        }
      }
      setActiveHref(current)
    }

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateOnScroll)
      }
    }

    updateOnScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <header className={`${styles.header} ${scrolled ? styles.scrolled : ''}`}>
      <div className={`container ${styles.inner}`}>
        <a href="#home" className={styles.logo} onClick={close}>
          Sangram<span>.</span>
        </a>

        <nav className={`${styles.nav} ${open ? styles.open : ''}`} aria-label="Primary">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={activeHref === link.href ? styles.navActive : ''}
              onClick={close}
            >
              {link.label}
            </a>
          ))}
          <Button
            href="/resume.pdf"
            download
            variant="primary"
            className={styles.resume}
            magnetic={false}
          >
            Resume
          </Button>
        </nav>

        <button
          type="button"
          className={`${styles.toggle} ${open ? styles.toggleOpen : ''}`}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span />
          <span />
        </button>
      </div>

      <span
        className={styles.scrollProgress}
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />
    </header>
  )
}
