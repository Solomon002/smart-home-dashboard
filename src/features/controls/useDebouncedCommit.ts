import { useEffect, useRef, useState } from 'react'

/**
 * For sliders and dials: shows each change at once, but only sends the value
 * after the user pauses, so one drag becomes one command.
 */
export function useDebouncedCommit<T>(value: T, commit: (next: T) => void, delayMs = 300) {
  const [draft, setDraft] = useState<{ value: T } | null>(null)
  const waiting = useRef<{ value: T } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const latest = useRef({ value, commit })

  useEffect(() => {
    latest.current = { value, commit }
  })

  const flush = useRef(() => {
    clearTimeout(timer.current)
    const next = waiting.current
    waiting.current = null
    setDraft(null)
    if (next && next.value !== latest.current.value) latest.current.commit(next.value)
  })

  // Don't lose a change if the control closes before the pause is over.
  useEffect(() => {
    const send = flush.current
    return () => send()
  }, [])

  const change = (next: T) => {
    waiting.current = { value: next }
    setDraft({ value: next })
    clearTimeout(timer.current)
    timer.current = setTimeout(flush.current, delayMs)
  }

  return [draft ? draft.value : value, change] as const
}
