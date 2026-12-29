import { useAppStore } from '../../store/useAppStore'
import { Sheet } from '../../ui/Sheet'

const CREDITS: Array<[string, string, string]> = [
  ['free-exercise-db by yuhonas (Unlicense), with its exercise images', 'https://github.com/yuhonas/free-exercise-db', 'Exercise data'],
  ['react-body-highlighter (MIT)', 'https://github.com/giavinh79/react-body-highlighter', 'Muscle map'],
  ['MediaPipe Tasks Vision, Pose Landmarker Lite (Apache-2.0)', 'https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker', 'Form check'],
  ['NIN IFCT 2017, used as reference for original portion estimates', 'https://www.nin.res.in', 'Food data'],
  ['Manrope (SIL OFL 1.1)', 'https://fonts.google.com/specimen/Manrope', 'Typeface'],
  ['Lucide icons (ISC)', 'https://lucide.dev', 'Icons'],
  ['React, Vite, Tailwind CSS, Zustand (MIT), idb-keyval (Apache-2.0), qrcode (MIT)', 'https://react.dev', 'Tooling'],
]

export function CreditsSafetyModal() {
  const close = useAppStore((s) => s.openSheet)
  return (
    <Sheet title="About RepForward" onClose={() => close(null)}>
      <p className="muted">Built for the SKG Real Estate Developers LLP AI Product Development and Agentic AI Internship, Round 2. Every rep moves you forward. No pressure, just progress.</p>
      <div className="card">
        <h3 className="h3">Safety</h3>
        <p className="muted">RepForward is not medical advice and does not diagnose or treat anything. Warm up, progress gradually, use a spotter for heavy barbell lifts, and stop on pain. See a professional if you have a health condition or concern.</p>
      </div>
      <div className="card">
        <h3 className="h3">Privacy</h3>
        <p className="muted">No account. This demo starts with fictional sample progress and squad members; your changes stay in this browser. Camera frames are processed locally and not saved. Voice input uses your browser’s speech service, which may process audio online.</p>
      </div>
      <div className="card stack">
        <h3 className="h3">Credits</h3>
        {CREDITS.map(([name, url, what]) => (
          <p key={name} className="muted">{what}: <a className="lime" href={url} target="_blank" rel="noreferrer">{name}</a></p>
        ))}
      </div>
    </Sheet>
  )
}
