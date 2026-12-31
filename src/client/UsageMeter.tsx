import * as React from 'react'
import type { Messages, UsageView } from './types.ts'
import { number } from './format.ts'
import { useStatDialog } from './useStatDialog.ts'
import { UsageIcon, UsagePanel } from './UsagePanel.tsx'

export interface UsageMeterProps {
  t: Messages
  value: UsageView | undefined
  Portal: React.ComponentType<React.PropsWithChildren>
}

/**
 * The composer-dock entry: one compact token reading that opens the session
 * breakdown in a non-modal dialog rendered through the host Portal. The host
 * owns styling injection, data subscription and session isolation.
 */
export function UsageMeter({ t, value, Portal }: UsageMeterProps) {
  const { open, toggle, triggerRef, panelRef, anchorName, panelId } = useStatDialog()
  const total = value?.total
  const status = value?.failed
    ? total == null
      ? t.failed
      : t.stale
    : value?.incomplete
      ? t.partial
      : ''
  const reading = total == null ? t.title : number(total) + t.unit(total)
  const label = [
    t.title,
    total == null ? '' : total.toLocaleString() + t.unit(total),
    status,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        className="dsu-button"
        style={{ anchorName }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={label}
        onClick={(event) => toggle(event.detail === 0)}
      >
        <UsageIcon size={14} />
        {reading}
        {status === '' ? null : ' *'}
      </button>
      {open && (
        <Portal>
          <div
            ref={panelRef}
            id={panelId}
            className="dsu-panel"
            role="dialog"
            aria-label={t.title}
            tabIndex={-1}
            style={{ positionAnchor: anchorName }}
          >
            <UsagePanel t={t} value={value} />
          </div>
        </Portal>
      )}
    </>
  )
}
