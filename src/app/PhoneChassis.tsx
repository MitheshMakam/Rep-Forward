import type { ReactNode } from 'react'

/** Mobile-only by design: full screen on phones, a 430px phone frame on wider screens. */
export function PhoneChassis({ children }: { children: ReactNode }) {
  return <div className="phone">{children}</div>
}
