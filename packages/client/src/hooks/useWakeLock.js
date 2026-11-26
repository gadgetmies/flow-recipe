// Keep the screen on while `active` (cooking with messy hands: nobody wants to unlock the phone between steps).
// Uses the Screen Wake Lock API where available and re-acquires it when the tab becomes visible again.

import { useEffect } from 'react'

export default function useWakeLock(active) {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !navigator.wakeLock?.request) return undefined
    let lock = null
    let cancelled = false
    const acquire = async () => {
      try {
        if (document.visibilityState !== 'visible') return
        lock = await navigator.wakeLock.request('screen')
        if (cancelled) lock.release().catch(() => {})
      } catch (e) {
        // denied (battery saver, unsupported context): the app works without it
      }
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') acquire()
    }
    acquire()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      if (lock) lock.release().catch(() => {})
    }
  }, [active])
}
