import { useEffect, useId, useRef, useState } from 'react'

export function useStatDialog() {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const keyboardOpen = useRef(false)
  const id = useId().replace(/[^\w-]/g, '')

  function toggle(keyboard: boolean) {
    keyboardOpen.current = keyboard
    setOpen(previous => !previous)
  }

  useEffect(() => {
    const trigger = triggerRef.current
    if (!open || !trigger) return
    const doc = trigger.ownerDocument
    if (keyboardOpen.current) panelRef.current?.focus()

    const dismissOutside = (event: Event) => {
      const path = event.composedPath()
      const panel = panelRef.current
      if (path.includes(trigger) || (panel && path.includes(panel))) return
      setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return
      setOpen(false)
      // Don't steal focus from the editor if the user has tabbed away.
      if (panelRef.current?.contains(doc.activeElement)) triggerRef.current?.focus()
    }

    // Keyboard activation of another pill fires click without pointerdown.
    doc.addEventListener('pointerdown', dismissOutside, true)
    doc.addEventListener('click', dismissOutside, true)
    doc.addEventListener('keydown', escape)
    return () => {
      doc.removeEventListener('pointerdown', dismissOutside, true)
      doc.removeEventListener('click', dismissOutside, true)
      doc.removeEventListener('keydown', escape)
    }
  }, [open])

  return { open, toggle, triggerRef, panelRef, anchorName: `--dsu-${id}`, panelId: `dsu-${id}` }
}
