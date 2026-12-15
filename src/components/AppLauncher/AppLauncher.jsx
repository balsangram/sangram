import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { animate, createScope, stagger } from 'animejs'
import {
  ArrowUpRight,
  Award,
  Briefcase,
  Code2,
  CornerDownLeft,
  FolderGit2,
  GraduationCap,
  Home,
  Mail,
  Palette,
  Phone,
  User,
  X,
} from 'lucide-react'
import { BountyScrollIcon, StrawHatIcon } from '../OnePieceIcons/OnePieceIcons'
import { COLOR_EFFECTS } from '../../utils/colorEffects'
import { contactInfo, projects } from '../../utils/data'
import styles from './AppLauncher.module.css'

function GitHubIcon({ size = 17 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.2-3.37-1.2-.45-1.15-1.1-1.46-1.1-1.46-.9-.62.07-.6.07-.6 1 .07 1.52 1.03 1.52 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.8c.85 0 1.7.11 2.5.34 1.9-1.29 2.74-1.02 2.74-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.86v2.76c0 .26.18.58.69.48A10 10 0 0 0 12 2Z"
      />
    </svg>
  )
}

function LinkedInIcon({ size = 17 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M6.94 8.5H3.75V20h3.19V8.5ZM5.34 7.07a1.85 1.85 0 1 0 0-3.7 1.85 1.85 0 0 0 0 3.7ZM20.25 20h-3.18v-5.6c0-1.34-.02-3.06-1.86-3.06-1.87 0-2.15 1.45-2.15 2.96V20H9.88V8.5h3.05v1.57h.04c.43-.8 1.47-1.65 3.02-1.65 3.23 0 3.83 2.13 3.83 4.9V20Z"
      />
    </svg>
  )
}

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'sections', label: 'Sections' },
  { id: 'projects', label: 'Projects' },
  { id: 'links', label: 'Links' },
]

const SECTION_ITEMS = [
  { id: 'sec-home', title: 'Home', subtitle: 'Top hero', href: '#home', icon: Home, tone: '13, 107, 99' },
  { id: 'sec-about', title: 'About', subtitle: 'Overview & focus', href: '#about', icon: User, tone: '37, 99, 235' },
  { id: 'sec-skills', title: 'Skills', subtitle: 'Tech stack', href: '#skills', icon: Code2, tone: '124, 58, 237' },
  {
    id: 'sec-experience',
    title: 'Experience',
    subtitle: 'Work timeline',
    href: '#experience',
    icon: Briefcase,
    tone: '217, 119, 6',
  },
  {
    id: 'sec-projects',
    title: 'Projects',
    subtitle: 'Featured builds',
    href: '#projects',
    icon: FolderGit2,
    tone: '5, 150, 105',
  },
  {
    id: 'sec-education',
    title: 'Education',
    subtitle: 'B.Tech CS · SUIIT',
    href: '#education',
    icon: GraduationCap,
    tone: '14, 165, 233',
  },
  {
    id: 'sec-achievements',
    title: 'Achievements',
    subtitle: 'Key highlights',
    href: '#achievements',
    icon: Award,
    tone: '220, 38, 38',
  },
  { id: 'sec-contact', title: 'Contact', subtitle: 'Get in touch', href: '#contact', icon: Mail, tone: '219, 39, 119' },
]

const PROJECT_TONES = [
  '14, 165, 233',
  '16, 185, 129',
  '245, 158, 11',
  '139, 92, 246',
  '239, 68, 68',
]

const LINK_ITEMS = [
  {
    id: 'link-resume',
    title: 'Resume PDF',
    subtitle: 'Download CV',
    href: '/resume.pdf',
    download: 'Sangram-Bal-Resume.pdf',
    icon: BountyScrollIcon,
    tone: '180, 83, 9',
  },
  {
    id: 'link-github',
    title: 'GitHub',
    subtitle: 'github.com/balsangram',
    href: contactInfo.github,
    external: true,
    icon: GitHubIcon,
    tone: '99, 102, 241',
  },
  {
    id: 'link-linkedin',
    title: 'LinkedIn',
    subtitle: 'Professional profile',
    href: contactInfo.linkedin,
    external: true,
    icon: LinkedInIcon,
    tone: '37, 99, 235',
  },
  {
    id: 'link-email',
    title: 'Email',
    subtitle: contactInfo.email,
    href: `mailto:${contactInfo.email}`,
    icon: Mail,
    tone: '220, 38, 38',
  },
  {
    id: 'link-phone',
    title: 'Phone',
    subtitle: contactInfo.phone,
    href: `tel:${contactInfo.phone.replace(/\s/g, '')}`,
    icon: Phone,
    tone: '5, 150, 105',
  },
]

export default function AppLauncher({ open, onClose, colorId = 'auto', onSelectColor }) {
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)
  const dialogRef = useRef(null)

  const projectItems = useMemo(
    () =>
      projects.map((project, index) => ({
        id: `proj-${project.title.toLowerCase()}`,
        title: project.title,
        subtitle: project.category,
        href: project.github,
        external: true,
        icon: FolderGit2,
        tone: PROJECT_TONES[index % PROJECT_TONES.length],
      })),
    []
  )

  useEffect(() => {
    if (!open) return undefined

    setQuery('')
    setTab('all')
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 20)

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let scope = null
    if (!reduceMotion && dialogRef.current) {
      scope = createScope({ root: dialogRef }).add(() => {
        animate(dialogRef.current, {
          scale: [0.94, 1],
          translateY: [16, 0],
          opacity: [0, 1],
          duration: 380,
          ease: 'outBack(1.3)',
        })

        animate('[data-anime="tile"]', {
          translateY: [10, 0],
          opacity: [0, 1],
          duration: 340,
          delay: stagger(24),
          ease: 'outCubic',
        })
      })
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      clearTimeout(focusTimer)
      scope?.revert()
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  const normalized = query.trim().toLowerCase()
  const filterItems = (items) =>
    normalized
      ? items.filter(
          (item) =>
            item.title.toLowerCase().includes(normalized) ||
            item.subtitle.toLowerCase().includes(normalized)
        )
      : items

  const groups = [
    { id: 'sections', label: 'Sections', items: filterItems(SECTION_ITEMS) },
    { id: 'projects', label: 'Projects', items: filterItems(projectItems) },
    { id: 'links', label: 'Quick Links', items: filterItems(LINK_ITEMS) },
  ].filter((group) => (tab === 'all' ? group.items.length > 0 : group.id === tab))

  const hasResults = groups.some((group) => group.items.length > 0)

  const handleSectionClick = (event, href) => {
    event.preventDefault()
    onClose()
    const target = document.querySelector(href)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' })
    } else {
      window.location.hash = href
    }
  }

  return createPortal(
    <div
      className={styles.backdrop}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Wanted Navigator quick app launcher"
      >
        <div className={styles.wantedHeader}>
          <div className={styles.wantedSeal}>
            <span className={styles.wantedTitle}>WANTED</span>
            <span className={styles.wantedSub}>DEAD OR ALIVE · GRAND LINE NAVIGATOR</span>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close launcher"
            title="Close (Esc)"
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <div className={styles.header}>
          <div className={styles.searchBar}>
            <StrawHatIcon size={20} className={styles.searchIcon} />
            <input
              ref={inputRef}
              type="text"
              className={styles.searchInput}
              placeholder="Jump to section, project, or link..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Filter launcher shortcuts"
            />
          </div>
          <span className={styles.bountyMark} aria-hidden="true">
            ฿ 3,000,000,000-
          </span>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.tabs} role="tablist" aria-label="Launcher categories">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`${styles.tabBtn} ${tab === item.id ? styles.tabActive : ''}`}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {onSelectColor ? (
            <div className={styles.colorBar} role="group" aria-label="Color effects">
              <Palette size={13} strokeWidth={2} className={styles.paletteIcon} aria-hidden="true" />
              {COLOR_EFFECTS.map((effect) => (
                <button
                  key={effect.id}
                  type="button"
                  title={`${effect.label} color effect`}
                  aria-label={`${effect.label} color effect`}
                  aria-pressed={colorId === effect.id}
                  className={`${styles.swatchBtn} ${colorId === effect.id ? styles.swatchActive : ''}`}
                  style={{ background: effect.swatch }}
                  onClick={() => onSelectColor(effect.id)}
                />
              ))}
            </div>
          ) : null}
        </div>

        <div className={styles.body}>
          {hasResults ? (
            groups.map((group) => (
              <section key={group.id} className={styles.group}>
                <h3 className={styles.groupTitle}>{group.label}</h3>
                <div className={styles.grid}>
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const isSection = item.href.startsWith('#')

                    return (
                      <a
                        key={item.id}
                        data-anime="tile"
                        href={item.href}
                        download={item.download}
                        target={item.external ? '_blank' : undefined}
                        rel={item.external ? 'noreferrer' : undefined}
                        className={styles.tile}
                        style={{ ['--tile-rgb']: item.tone }}
                        onClick={
                          isSection
                            ? (e) => handleSectionClick(e, item.href)
                            : () => onClose()
                        }
                      >
                        <span className={styles.tileIcon} aria-hidden="true">
                          <Icon size={17} strokeWidth={2} />
                        </span>
                        <span className={styles.tileCopy}>
                          <strong className={styles.tileTitle}>{item.title}</strong>
                          <span className={styles.tileSub}>{item.subtitle}</span>
                        </span>
                        <span className={styles.tileArrow} aria-hidden="true">
                          {item.external ? (
                            <ArrowUpRight size={14} strokeWidth={2} />
                          ) : (
                            <CornerDownLeft size={13} strokeWidth={2} />
                          )}
                        </span>
                      </a>
                    )
                  })}
                </div>
              </section>
            ))
          ) : (
            <p className={styles.empty}>No matching bounty shortcuts for &ldquo;{query}&rdquo;.</p>
          )}
        </div>

        <div className={styles.footer}>
          <span className={styles.marineStamp}>MARINE · CTRL+K / CMD+K</span>
          <span>ESC TO CLOSE</span>
        </div>
      </div>
    </div>,
    document.body
  )
}
