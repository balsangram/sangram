import { useEffect, useRef, useState } from 'react'
import { createScope, createTimeline, stagger } from 'animejs'
import Button from '../Button/Button'
import { typingRoles } from '../../utils/data'
import styles from './Hero.module.css'

export default function Hero({ ready = true }) {
  const [roleIndex, setRoleIndex] = useState(0)
  const [text, setText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const copyRef = useRef(null)

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!ready || reduceMotion || !copyRef.current) return undefined

    const scope = createScope({ root: copyRef }).add(() => {
      createTimeline()
        .add('[data-anime="hero-burst"]', {
          scale: [0.35, 1.9],
          opacity: [0.6, 0],
          duration: 900,
          ease: 'outExpo',
        })
        .add('[data-anime="hero-slash"]', {
          scaleX: [0, 1],
          opacity: [0, 0.8, 0],
          duration: 700,
          delay: stagger(70),
          ease: 'outExpo',
        }, 40)
        .add('[data-anime="hero-title"]', {
          scale: [1.14, 1],
          translateX: [-26, 0],
          opacity: [0, 1],
          duration: 720,
          ease: 'outBack(1.35)',
        }, 60)
        .add('[data-anime="hero-item"]', {
          translateY: [24, 0],
          opacity: [0, 1],
          duration: 680,
          delay: stagger(85),
          ease: 'outExpo',
        }, 180)
    })

    return () => scope.revert()
  }, [ready])

  useEffect(() => {
    const current = typingRoles[roleIndex]
    const speed = deleting ? 38 : 78

    if (!deleting && text === current) {
      const pause = setTimeout(() => setDeleting(true), 1400)
      return () => clearTimeout(pause)
    }

    if (deleting && text === '') {
      setDeleting(false)
      setRoleIndex((index) => (index + 1) % typingRoles.length)
      return undefined
    }

    const timer = setTimeout(() => {
      const next = deleting
        ? current.slice(0, text.length - 1)
        : current.slice(0, text.length + 1)
      setText(next)
    }, speed)

    return () => clearTimeout(timer)
  }, [text, deleting, roleIndex])

  return (
    <section id="home" className={styles.hero}>
      <div className={`container ${styles.layout}`}>
        <div ref={copyRef} className={styles.copy}>
          <span data-anime="hero-burst" className={styles.animeBurst} aria-hidden="true" />
          <span data-anime="hero-slash" className={styles.animeSlash} aria-hidden="true" />
          <span
            data-anime="hero-slash"
            className={`${styles.animeSlash} ${styles.animeSlashTwo}`}
            aria-hidden="true"
          />

          <p data-anime="hero-item" className={styles.hello}>
            Hello,
          </p>
          <h1 data-anime="hero-title" className={styles.title}>
            I&apos;m
            <span className={styles.heroName}>Sangram Bal</span>
          </h1>
          <p data-anime="hero-item" className={styles.role}>
            Full Stack MERN Developer
          </p>
          <p data-anime="hero-item" className={styles.typing}>
            <span className={styles.typed}>{text || '\u200B'}</span>
            <span
              className={`${styles.cursor} ${!text ? styles.cursorAtStart : ''}`}
              aria-hidden="true"
            />
          </p>
          <p data-anime="hero-item" className={styles.lede}>
            Building scalable backends and polished frontend experiences with
            clean architecture, modern APIs, and production-ready systems.
          </p>
          <div data-anime="hero-item" className={styles.actions}>
            <Button href="/resume.pdf" download>
              Download Resume
            </Button>
            <Button href="#projects" variant="secondary">
              View Projects
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
