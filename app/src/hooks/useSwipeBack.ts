import { useEffect, useRef, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'

const EDGE_WIDTH = 24
const MIN_SWIPE_DISTANCE = 60
const MAX_Y_DRIFT = 80

const TAB_PATHS = ['/', '/train', '/fuel', '/crew', '/profile']

export function useSwipeBack() {
  const navigate = useNavigate()
  const location = useLocation()
  const startRef = useRef<{ x: number; y: number } | null>(null)

  const isTabScreen = TAB_PATHS.includes(location.pathname)

  const onTouchStart = useCallback((e: TouchEvent) => {
    if (isTabScreen) return
    const touch = e.touches[0]
    if (touch.clientX <= EDGE_WIDTH) {
      startRef.current = { x: touch.clientX, y: touch.clientY }
    }
  }, [isTabScreen])

  const onTouchEnd = useCallback((e: TouchEvent) => {
    if (!startRef.current) return
    const touch = e.changedTouches[0]
    const dx = touch.clientX - startRef.current.x
    const dy = Math.abs(touch.clientY - startRef.current.y)
    startRef.current = null

    if (dx >= MIN_SWIPE_DISTANCE && dy <= MAX_Y_DRIFT) {
      navigate(-1)
    }
  }, [navigate])

  useEffect(() => {
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
    }
  }, [onTouchStart, onTouchEnd])
}
