import { useEffect, useRef } from 'react'
import { animate, createScope, set, stagger } from 'animejs'

export default function useInView(options = {}) {
  const ref = useRef(null)
  const {
    threshold = 0.04,
    rootMargin = '20px 0px -20px 0px',
    once = false,
    staggerSelector = null,
    staggerChildren = false,
    staggerDelay = 85,
    fromX = 0,
    fromY = 26,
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

    const resetTargets = () => {
      if (!hasStagger) return
      scope?.revert()
      scope = createScope({ root: ref }).add(() => {
        set(targets, { opacity: 0, translateX: fromX, translateY: fromY, scale: 0.96 })
      })
    }

    resetTargets()

    const playReveal = () => {
      if (revealed) return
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
          duration: 640,
          delay: stagger(staggerDelay),
          ease: 'outCubic',
        })
      })
    }

    const hideReveal = () => {
      if (once || !revealed) return
      revealed = false
      node.classList.remove('visible')
      resetTargets()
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
        } else {
          hideReveal()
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
