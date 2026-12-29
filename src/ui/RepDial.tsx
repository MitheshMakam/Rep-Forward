import type { ReactNode } from 'react'

/** Signature element: a ring of rep ticks that light up one by one. */
export function RepDial({ total, filled, size = 188, label, children }: { total: number; filled: number; size?: number; label: string; children: ReactNode }) {
  return (
    <div style={{ position: 'relative', width: size, height: size, margin: '0 auto' }} role="img" aria-label={label}>
      <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <line key={i} className={`dial-tick${i < filled ? ' on' : ''}`} x1="100" y1="8" x2="100" y2="26"
            strokeWidth={total > 30 ? 4 : 7} strokeLinecap="round" transform={`rotate(${(360 / total) * i} 100 100)`} />
        ))}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', textAlign: 'center' }}>{children}</div>
    </div>
  )
}
