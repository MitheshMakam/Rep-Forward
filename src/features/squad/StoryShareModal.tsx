import { Download, Share2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { dayKey, niceDate } from '../../lib/date'
import { useAppStore } from '../../store/useAppStore'
import { Sheet } from '../../ui/Sheet'

export function StoryShareModal() {
  const s = useAppStore()
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let cancelled = false
    const paint = () => {
      const g = ref.current?.getContext('2d')
      if (!g || cancelled) return
      const font = (size: number, weight = 800) => `${weight} ${size}px 'Manrope Variable', system-ui, sans-serif`
      g.fillStyle = '#050706'; g.fillRect(0, 0, 1080, 1920)
      const glow = g.createRadialGradient(540, 0, 0, 540, 0, 1200)
      glow.addColorStop(0, '#1c3312'); glow.addColorStop(1, 'rgba(5,7,6,0)')
      g.fillStyle = glow; g.fillRect(0, 0, 1080, 1920)

      const today = s.sessions.filter((x) => dayKey(new Date(x.dateIso)) === dayKey(new Date()))
      const minutes = today.reduce((t, x) => t + x.durationMin, 0)
      const muscles = [...new Set(today.flatMap((x) => x.musclesTrained))]

      g.textAlign = 'center'; g.fillStyle = '#a4aea5'; g.font = font(40, 600)
      g.fillText(niceDate(new Date()), 540, 170)
      g.fillStyle = '#f4f7f2'; g.font = font(66)
      g.fillText('Every rep moves you forward', 540, 290)

      for (let i = 0; i < 30; i++) {
        g.save(); g.translate(540, 760); g.rotate((i / 30) * Math.PI * 2)
        g.strokeStyle = i < Math.min(30, s.profile.streakDays) ? '#b7ff00' : '#1a241c'
        g.lineWidth = 30; g.lineCap = 'round'
        g.beginPath(); g.moveTo(0, -290); g.lineTo(0, -350); g.stroke(); g.restore()
      }
      g.fillStyle = '#b7ff00'; g.font = font(220); g.fillText(String(s.profile.streakDays), 540, 810)
      g.fillStyle = '#f4f7f2'; g.font = font(48, 700); g.fillText('day streak', 540, 890)

      g.font = font(100); g.fillText(minutes ? `${minutes} min` : 'Ready', 540, 1280)
      g.fillStyle = '#a4aea5'; g.font = font(40, 600)
      g.fillText(minutes ? 'moved today' : 'for one small step', 540, 1345)
      g.fillText(muscles.length ? `Muscles lit: ${muscles.slice(0, 3).join(', ')}` : `${s.profile.totalActiveDays} active days so far`, 540, 1450)

      g.fillStyle = '#b7ff00'; g.beginPath(); g.roundRect(190, 1580, 700, 130, 65); g.fill()
      g.fillStyle = '#101800'; g.font = font(48); g.fillText(s.squad.name, 540, 1662)
      g.fillStyle = '#a4aea5'; g.font = font(36, 600); g.fillText('RepForward. No pressure, just progress.', 540, 1820)
    }
    paint()
    document.fonts?.ready.then(paint)
    return () => { cancelled = true }
  }, [s.profile, s.sessions, s.squad.name])

  const blob = () => new Promise<Blob | null>((res) => ref.current!.toBlob(res, 'image/png'))
  const download = async () => {
    const b = await blob()
    if (!b) return s.notify('Could not create the image in this browser.')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(b); a.download = 'repforward-story.png'; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    s.notify('Story card downloaded')
  }
  const share = async () => {
    const b = await blob()
    const file = b && new File([b], 'repforward-story.png', { type: 'image/png' })
    if (file && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }) } catch { /* closed by user */ }
    } else await download()
  }

  return (
    <Sheet title="Your story card" onClose={() => s.openSheet(null)}>
      <canvas ref={ref} width={1080} height={1920} aria-label="Story card preview"
        style={{ width: 210, margin: '0 auto', borderRadius: 18, border: '1px solid var(--border-card)' }} />
      <button className="btn-primary" onClick={download}><Download size={18} /> Download PNG</button>
      <button className="btn-secondary" onClick={share}><Share2 size={16} /> Share</button>
    </Sheet>
  )
}
