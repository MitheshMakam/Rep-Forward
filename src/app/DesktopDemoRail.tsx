import { Gift, PanelRightClose, PanelRightOpen, RotateCcw, SkipForward, UserPlus, Zap } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { useAppStore } from '../store/useAppStore'

export function DesktopDemoRail() {
  const s = useAppStore()
  const [open, setOpen] = useState(true)
  const [qr, setQr] = useState('')
  const hosted = location.protocol.startsWith('http') && !['localhost', '127.0.0.1'].includes(location.hostname)

  useEffect(() => {
    if (hosted) QRCode.toDataURL(location.origin + location.pathname, { margin: 1, width: 240, color: { dark: '#101800', light: '#f4f7f2' } }).then(setQr).catch(() => setQr(''))
  }, [hosted])

  if (!open) {
    return <button className="btn-secondary rail-open" onClick={() => setOpen(true)}><PanelRightOpen size={16} /> Demo controls</button>
  }
  return (
    <aside className="rail" aria-label="Judge and demo controls">
      <div className="between">
        <h2 className="h2">Demo controls</h2>
        <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Hide demo controls"><PanelRightClose size={17} /></button>
      </div>
      <p className="muted">For reviewers. Try a situation without waiting a day.</p>
      <button className="btn-secondary" onClick={s.simulateMissedDay}><SkipForward size={16} /> Simulate missed day</button>
      <button className="btn-secondary" onClick={s.simulateCheckIn}><UserPlus size={16} /> Simulate squad check-in</button>
      <button className="btn-secondary" onClick={s.toggleFlex}><Zap size={16} /> Toggle Flex Rep</button>
      <button className="btn-secondary" onClick={s.resetDemo}><RotateCcw size={16} /> Reset demo data</button>
      <button className="btn-secondary" onClick={s.previewArcadeNotice}><Gift size={16} /> Preview 150-day drop popup</button>
      <div className="card stack" style={{ gap: 8 }}>
        <h3 className="h3">Arcade milestone jump</h3>
        <div className="wrap">
          {[11, 30, 70, 100, 150].map((days) => <button key={days} className="chip" onClick={() => s.setDemoActiveDays(days)}>{days} active days</button>)}
        </div>
        <p className="muted">Demo only. These presets change the active-day total.</p>
      </div>
      <div className="card stack" style={{ gap: 8 }}>
        <h3 className="h3">Keyboard</h3>
        <p className="muted"><kbd>1</kbd> to <kbd>5</kbd> switch tabs</p>
        <p className="muted"><kbd>Space</kbd> start or pause the workout timer</p>
        <p className="muted"><kbd>M</kbd> toggle Flex Rep</p>
      </div>
      <div className="card stack" style={{ gap: 8, alignItems: 'center', textAlign: 'center' }}>
        <h3 className="h3">Open on your phone</h3>
        {qr ? <img src={qr} alt="QR code for this app" width={120} height={120} style={{ borderRadius: 10 }} />
          : <p className="muted">A QR code appears here once the app is on a public link.</p>}
      </div>
    </aside>
  )
}
