import { useEffect, useRef, useState } from 'react'
import { animate, createScope, set, stagger } from 'animejs'
import SectionTitle from '../SectionTitle/SectionTitle'
import { skillCategories } from '../../utils/data'
import styles from './Skills.module.css'

function SkillBars({ skills, active, categoryKey }) {
  const listRef = useRef(null)

  useEffect(() => {
    const listNode = listRef.current
    if (!listNode) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const fills = Array.from(listNode.querySelectorAll('[data-skill-fill]'))
    const items = Array.from(listNode.querySelectorAll('[data-skill-item]'))
    const counters = Array.from(listNode.querySelectorAll('[data-skill-counter]'))

    if (!active) {
      fills.forEach((fill) => {
        fill.style.transform = 'scaleX(0)'
      })
      return undefined
    }

    if (reduceMotion) {
      fills.forEach((fill) => {
        fill.style.transform = 'scaleX(1)'
      })
      counters.forEach((counter) => {
        counter.textContent = `${counter.dataset.level}%`
      })
      return undefined
    }

    const scope = createScope({ root: listRef }).add(() => {
      set(items, { opacity: 0, translateX: -20 })
      set(fills, { scaleX: 0 })

      animate(items, {
        opacity: [0, 1],
        translateX: [-20, 0],
        duration: 540,
        delay: stagger(85),
        ease: 'outExpo',
      })

      animate(fills, {
        scaleX: [0, 1],
        duration: 950,
        delay: stagger(95, { start: 110 }),
        ease: 'outExpo',
      })

      counters.forEach((counter, index) => {
        const targetLevel = Number(counter.dataset.level || 0)
        const state = { val: 0 }
        animate(state, {
          val: targetLevel,
          duration: 950,
          delay: 110 + index * 95,
          ease: 'outExpo',
          onUpdate: () => {
            counter.textContent = `${Math.round(state.val)}%`
          },
        })
      })
    })

    return () => scope.revert()
  }, [active, categoryKey])

  return (
    <ul ref={listRef} className={styles.bars}>
      {skills.map((skill) => (
        <li key={skill.name} data-skill-item>
          <div className={styles.row}>
            <span className={styles.name}>{skill.name}</span>
            <span className={styles.level} data-skill-counter data-level={skill.level}>
              {skill.level}%
            </span>
          </div>
          <div className={styles.track}>
            <div
              className={styles.fill}
              data-skill-fill
              style={{ width: `${skill.level}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

export default function Skills() {
  const [activeTab, setActiveTab] = useState(0)
  const [visible, setVisible] = useState(false)
  const ref = useRef(null)
  const category = skillCategories[activeTab]

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined

    const rect = node.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
      setVisible(true)
      return undefined
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.unobserve(node)
        }
      },
      { threshold: 0.02, rootMargin: '0px 0px -10px 0px' }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const handleSelectTab = (index) => {
    setActiveTab(index)
    setVisible(true)
  }

  return (
    <section id="skills" className="section">
      <div className="container">
        <SectionTitle
          eyebrow="Skills"
          title="A stack tuned for modern products."
          description="Frontend polish, backend reliability, and the tooling that keeps systems shipping."
        />

        <div ref={ref} className={styles.wrap}>
          <div className={styles.tabs} role="tablist" aria-label="Skill categories">
            {skillCategories.map((item, index) => (
              <button
                key={item.title}
                type="button"
                role="tab"
                aria-selected={activeTab === index}
                className={`${styles.tab} ${activeTab === index ? styles.active : ''}`}
                onClick={() => handleSelectTab(index)}
              >
                {item.title}
              </button>
            ))}
          </div>

          <div className={styles.panel}>
            <h3>{category.title}</h3>
            <SkillBars
              key={category.title}
              skills={category.skills}
              active={visible}
              categoryKey={category.title}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
