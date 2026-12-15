import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function useFullPageScroll() {
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return undefined

    const boundNodes = new WeakSet()
    const ctx = gsap.context(() => {})

    const bindScrollTargets = () => {
      ctx.add(() => {
        const heroLayout = document.querySelector('#home > div')
        if (heroLayout && !boundNodes.has(heroLayout)) {
          boundNodes.add(heroLayout)
          gsap.fromTo(
            heroLayout,
            { y: 0, opacity: 1 },
            {
              y: -44,
              opacity: 0.22,
              ease: 'none',
              scrollTrigger: {
                trigger: '#home',
                start: 'top top',
                end: 'bottom top',
                scrub: 0.65,
              },
            }
          )
        }

        const sectionContainers = document.querySelectorAll('section.section > .container')
        sectionContainers.forEach((container) => {
          if (boundNodes.has(container)) return
          boundNodes.add(container)
          gsap.fromTo(
            container,
            { y: 24 },
            {
              y: -14,
              ease: 'none',
              scrollTrigger: {
                trigger: container.closest('section') || container,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.7,
              },
            }
          )
        })

        const footerEl = document.querySelector('footer')
        if (footerEl && !boundNodes.has(footerEl)) {
          boundNodes.add(footerEl)
          const footerInner = footerEl.querySelector('.container')
          if (footerInner) {
            gsap.fromTo(
              footerInner,
              { y: 26, opacity: 0.45 },
              {
                y: 0,
                opacity: 1,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: footerEl,
                  start: 'top 96%',
                  end: 'top 62%',
                  scrub: 0.6,
                },
              }
            )
          }
        }
      })

      ScrollTrigger.refresh()
    }

    bindScrollTargets()

    const mainNode = document.querySelector('main') || document.body
    const mutationObserver = new MutationObserver(() => {
      bindScrollTargets()
    })
    mutationObserver.observe(mainNode, { childList: true, subtree: true })

    return () => {
      mutationObserver.disconnect()
      ctx.revert()
    }
  }, [])
}
