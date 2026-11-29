import { useEffect, useRef } from 'react'
import { animate, createScope, set, stagger } from 'animejs'

export default function useInView(options = {}) {
  const ref = useRef(null)
  const {
    threshold = 0.06,
    rootMargin = '0px 0px -15px 0px',
    once = true,
    staggerSelector = null,
    staggerChildren = false,
    staggerDelay = 95,
    fromX = 0,
    fromY = 24,
  } = options

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) {
      node.classList.add('visible')
      return undefined
    }

    const getTargets = () => {
      if (staggerSelector) {
        return Array.from(node.querySelectorAll(staggerSelector))
      }
      if (staggerChildren) {
        return Array.from(node.children)
      }
      return []
    }

    let scope = null
    let revealed = false
    const targets = getTargets()
    const hasStagger = targets.length > 0

      if (hasStagger) {
        scope = createScope({ root: ref }).add(() => {
          set(targets, { opacity: 0, translateX: fromX, translateY: fromY, scale: 0.96 })
        })
      }

      const playReveal = () => {
        if (revealed && once) return
        revealed = true
        node.classList.add('visible')
        if (!hasStagger) return

        scope?.revert()
        scope = createScope({ root: ref }).add(() => {
          animate(targets, {
            opacity: [0, 1],
            translateX: [fromX, 0],
            translateY: [fromY, 0],
            scale: [0.96, 1],
            duration: 680,
            delay: stagger(staggerDelay),
            ease: 'outBack(1.2)',
          })
        })
      }

    const rect = node.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
      playReveal()
      if (once) {
        return () => {
          scope?.revert()
        }
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          playReveal()
          if (once) observer.unobserve(node)
        } else if (!once) {
          revealed = false
          node.classList.remove('visible')
        }
      },
      { threshold, rootMargin }
    )

    observer.observe(node)
    return () => {
      observer.disconnect()
      scope?.revert()
    }
  }, [threshold, rootMargin, once, staggerSelector, staggerChildren, staggerDelay, fromX, fromY])

  return ref
}
