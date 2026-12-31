import * as React from 'react'
import type { Messages, UsageView } from './types.ts'
import { routeKey } from '../shared/usage.ts'
import { ambiguousModels, number, pct } from './format.ts'

/** Tone slots are theme mixes declared on the dialog in usage.css. */
const TONES = [
  'var(--dsu-tone-1)',
  'var(--dsu-tone-2)',
  'var(--dsu-tone-3)',
  'var(--dsu-tone-4)',
] as const

const COLUMNS = ['model', 'input', 'output', 'total', 'share'] as const

/** Bar-chart glyph shared by the dock trigger and the dialog heading. */
export function UsageIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      className="dsu-icon"
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M4 15V10M10 15V4M16 15V7"
        stroke="currentColor"
        strokeWidth={2.8}
        strokeLinecap="round"
      />
    </svg>
  )
}

export interface UsagePanelProps {
  t: Messages
  value: UsageView | undefined
}

/**
 * Dialog body: icon and title left, grand total right, a rule, then the
 * main/subagent subtotals and the per-model share table. Loading, empty,
 * failed, stale and incomplete readings stay inside the same heading frame.
 */
export function UsagePanel({ t, value }: UsagePanelProps) {
  const total = value?.total
  return (
    <>
      <div className="dsu-title">
        <span className="dsu-title-label">
          <UsageIcon />
          <span>{t.title}</span>
        </span>
        {total != null && (
          <span className="dsu-title-total">
            {number(total)}
            {t.unit(total)}
          </span>
        )}
      </div>
      <div className="dsu-title-rule" aria-hidden="true" />
      {value !== undefined && total != null ? (
        <UsageDetails t={t} value={value} total={total} />
      ) : (
        <p className="dsu-empty" role="status">
          {value === undefined
            ? t.loading
            : value.failed
              ? t.failed
              : value.incomplete
                ? t.partial
                : t.none}
        </p>
      )}
    </>
  )
}

function UsageDetails({ t, value, total }: { t: Messages; value: UsageView; total: number }) {
  const showProvider = ambiguousModels(value.rows)
  return (
    <>
      <dl className="dsu-breakdown">
        <dt>{t.main}</dt>
        <dd>{number(value.main)}</dd>
        <dt>{t.sub}</dt>
        <dd>{number(value.children)}</dd>
      </dl>
      {value.failed && (
        <p className="dsu-note" role="status">
          {t.stale}
        </p>
      )}
      {value.incomplete && (
        <p className="dsu-note" role="status">
          {t.partial}
        </p>
      )}
      {total > 0 && (
        <div className="dsu-bar" aria-hidden="true">
          {value.rows.map((row, index) =>
            row.total > 0 ? (
              <span
                key={routeKey(row)}
                style={{
                  flexGrow: row.total,
                  background: TONES[index % TONES.length],
                }}
              />
            ) : null,
          )}
        </div>
      )}
      <div className="dsu-table-wrap">
        <table className="dsu-table" aria-label={t.title}>
          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <th scope="col" key={column}>
                  {t[column]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {value.rows.map((row, index) => (
              <tr key={routeKey(row)}>
                <th scope="row">
                  <i
                    className="dsu-dot"
                    aria-hidden="true"
                    style={{ background: TONES[index % TONES.length] }}
                  />
                  {row.model || t.unknown}
                  {showProvider.has(row.model) && (
                    <small className="dsu-provider">{row.provider || t.unknownProvider}</small>
                  )}
                </th>
                <td>{number(row.input)}</td>
                <td>{number(row.output)}</td>
                <td>{number(row.total)}</td>
                <td>{total > 0 ? pct(row.total / total) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
