import { useEffect, useRef, useState } from 'react'

export default function RevealOnScroll({ children, className = '' }) {
  const containerRef = useRef(null)
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true
    if (typeof IntersectionObserver === 'undefined') return true
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    if (visible) return undefined
    const el = containerRef.current
    if (!el) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -20px 0px' },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [visible])

  return (
    <div
      ref={containerRef}
      className={`if-reveal-ready ${visible ? 'if-reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  )
}
