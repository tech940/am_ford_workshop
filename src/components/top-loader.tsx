'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

export function TopLoader() {
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const pathname = usePathname()

  useEffect(() => {
    // Handler for global link clicks to start loader immediately
    const handleAnchorClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      const anchor = target.closest('a')
      
      if (
        anchor && 
        anchor.href && 
        anchor.href.startsWith(window.location.origin) &&
        anchor.target !== '_blank' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        !event.altKey
      ) {
        // If it's an internal link and not a special click, start loader
        const url = new URL(anchor.href)
        if (url.pathname !== window.location.pathname) {
          setLoading(true)
          setProgress(30) // Initial jump
        }
      }
    }

    document.addEventListener('click', handleAnchorClick)

    // When pathname changes, it means navigation has finished.
    // Use requestAnimationFrame to defer the state update and avoid the 'cascading renders' warning
    const rafId = requestAnimationFrame(() => {
      setLoading(true)
      setProgress(0)
    })

    // Simulate progress
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          clearInterval(interval)
          return 90
        }
        return prev + 10
      })
    }, 50)

    // Complete loading
    const timeout = setTimeout(() => {
      setProgress(100)
      setTimeout(() => {
        setLoading(false)
        setProgress(0)
      }, 200)
    }, 300)

    return () => {
      document.removeEventListener('click', handleAnchorClick)
      cancelAnimationFrame(rafId)
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [pathname])

  if (!loading && progress === 0) return null

  return (
    <div
      className="fixed top-0 left-0 right-0 h-1 bg-transparent z-[9999] pointer-events-none"
      style={{
        opacity: loading ? 1 : 0,
        transition: 'opacity 0.2s ease-in-out',
      }}
    >
      <div
        className="h-full bg-gradient-to-r from-ford via-blue-500 to-ford shadow-lg shadow-ford/50"
        style={{
          width: `${progress}%`,
          transition: progress === 100 ? 'width 0.2s ease-out' : 'width 0.3s ease-in-out',
        }}
      />
    </div>
  )
}

// Made with Bob
