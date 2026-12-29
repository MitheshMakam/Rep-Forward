import { Camera, Play } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { analyzeFrame, demoPose, initialRepState, SKELETON, type Analysis, type Move, type Point } from '../../agents/formLens'
import { makeLog } from '../../agents/orchestrator'
import { useAppStore } from '../../store/useAppStore'
import { Sheet } from '../../ui/Sheet'

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@__MP_VERSION__/wasm'
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task'

async function loadLandmarker(): Promise<PoseLandmarker> {
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
  const files = await FilesetResolver.forVisionTasks(WASM.replace('__MP_VERSION__', __MP_VERSION__))
  const make = (delegate: 'GPU' | 'CPU') =>
    PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numPoses: 1 })
  try { return await make('GPU') } catch { return make('CPU') }
}

type Mode = 'idle' | 'loading' | 'live' | 'demo'

export function FormLensModal() {
  const openSheet = useAppStore((s) => s.openSheet)
  const [move, setMove] = useState<Move>('squat')
  const [mode, setMode] = useState<Mode>('idle')
  const [view, setView] = useState<Analysis | null>(null)
  const [notice, setNotice] = useState('')
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const landmarker = useRef<PoseLandmarker | null>(null)
  const raf = useRef(0)
  const run = useRef(0)

  const stop = useCallback(() => {
    run.current += 1
    cancelAnimationFrame(raf.current)
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    landmarker.current?.close()
    landmarker.current = null
  }, [])
  useEffect(() => stop, [stop])

  const draw = (lm: Point[] | null) => {
    const c = canvas.current
    const g = c?.getContext('2d')
    if (!c || !g) return
    g.clearRect(0, 0, c.width, c.height)
    if (!lm) return
    g.strokeStyle = '#b7ff00'; g.fillStyle = '#f4f7f2'; g.lineWidth = 6; g.lineCap = 'round'
    for (const [a, b] of SKELETON) {
      if ((lm[a]?.visibility ?? 0) < 0.4 || (lm[b]?.visibility ?? 0) < 0.4) continue
      g.beginPath(); g.moveTo(lm[a].x * c.width, lm[a].y * c.height); g.lineTo(lm[b].x * c.width, lm[b].y * c.height); g.stroke()
    }
    for (const i of new Set(SKELETON.flat())) {
      if ((lm[i]?.visibility ?? 0) < 0.4) continue
      g.beginPath(); g.arc(lm[i].x * c.width, lm[i].y * c.height, 5, 0, Math.PI * 2); g.fill()
    }
  }

  const startDemo = (m: Move, why = '') => {
    stop()
    const id = run.current
    setMode('demo'); setNotice(why)
    let state = initialRepState()
    const begin = performance.now()
    const loop = () => {
      if (id !== run.current) return
      const lm = demoPose(m, (performance.now() - begin) / 1000)
      const res = analyzeFrame(m, lm, state)
      state = res.state
      setView(res); draw(lm)
      raf.current = requestAnimationFrame(loop)
    }
    loop()
  }

  const startCamera = async (m: Move) => {
    stop()
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setMode('idle')
      setView(null)
      setNotice('Camera access needs HTTPS on your phone. This local Wi-Fi address uses HTTP. Open the app through an HTTPS link, or choose Watch the demo.')
      return
    }
    const id = run.current
    setMode('loading'); setView(null); setNotice('')
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 480, height: 640 }, audio: false })
      if (id !== run.current) return media.getTracks().forEach((t) => t.stop())
      stream.current = media
      const model = await loadLandmarker()
      if (id !== run.current) return model.close()
      landmarker.current = model
      const v = video.current!
      v.srcObject = media
      await v.play()
      const c = canvas.current!
      c.width = v.videoWidth; c.height = v.videoHeight
      setMode('live')
      let state = initialRepState()
      const loop = () => {
        if (id !== run.current) return
        if (v.readyState >= 2) {
          const lm = model.detectForVideo(v, performance.now()).landmarks[0]
          if (lm) {
            const res = analyzeFrame(m, lm, state)
            state = res.state
            setView(res); draw(lm)
          } else draw(null)
        }
        raf.current = requestAnimationFrame(loop)
      }
      loop()
    } catch (error) {
      if (id !== run.current) return
      stop()
      setMode('idle')
      setView(null)
      setNotice(error instanceof DOMException && error.name === 'NotAllowedError'
        ? 'Camera permission was blocked. Allow camera access for this HTTPS site in your browser settings, then try again.'
        : 'The camera or pose model could not start. Check camera permission and your connection, then retry or choose Watch the demo.')
    }
  }

  const pick = (m: Move) => { setMove(m); stop(); setMode('idle'); setView(null); draw(null); setNotice('') }

  const close = () => {
    const s = useAppStore.getState()
    if (view && mode === 'live') {
      s.markFormLens()
      s.addLog(makeLog('FormLens', 'form_check', move, `${view.state.repCount} reps seen`, 'Joint angles were computed on this device. No frames were stored or sent.'))
    }
    stop(); openSheet(null)
  }

  return (
    <Sheet title="FormLens" onClose={close}>
      <p className="muted">Video is processed on your device and never uploaded. Stand side-on with your whole body in view. This is a guide, not a professional assessment.</p>
      <div className="segment">
        {(['squat', 'pushup', 'hinge'] as const).map((m) => (
          <button key={m} aria-pressed={move === m} onClick={() => pick(m)}>{m === 'pushup' ? 'Push-up' : m === 'hinge' ? 'Hip hinge' : 'Squat'}</button>
        ))}
      </div>
      <div style={{ position: 'relative', aspectRatio: '3 / 4', borderRadius: 18, overflow: 'hidden', background: '#090d0a', border: '1px solid var(--border-card)', maxHeight: 360, margin: '0 auto', width: '100%', maxWidth: 270 }}>
        <video ref={video} muted playsInline style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)', display: mode === 'live' ? 'block' : 'none' }} />
        <canvas ref={canvas} width={480} height={640} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: mode === 'live' ? 'scaleX(-1)' : undefined }} />
        {mode === 'demo' && <span className="pill" style={{ position: 'absolute', top: 10, left: 10 }}>Simulated demo</span>}
        {(mode === 'idle' || mode === 'loading') && (
          <p className="muted" style={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', textAlign: 'center', padding: 20 }}>
            {mode === 'loading' ? 'Loading the pose model. The first time needs a connection and about 10 MB or more.' : 'Choose camera or demo below.'}
          </p>
        )}
      </div>
      {notice && <p className="muted" role="status">{notice}</p>}
      {view && (
        <div className="card between">
          <div style={{ textAlign: 'center' }}><div style={{ fontSize: 34, fontWeight: 800 }}>{view.state.repCount}</div><div className="muted">reps</div></div>
          <div style={{ flex: 1, textAlign: 'right' }}>
            <p className="h3 lime">{view.cue}</p>
            <p className="muted">{view.metricLabel} {view.angle}°, tracking {Math.round(view.confidence * 100)}%</p>
          </div>
        </div>
      )}
      <button className="btn-primary" onClick={() => startCamera(move)} disabled={mode === 'loading'}><Camera size={18} /> Use my camera</button>
      <button className="btn-secondary" onClick={() => { const c = canvas.current!; c.width = 480; c.height = 640; startDemo(move) }}><Play size={16} /> Watch the demo</button>
    </Sheet>
  )
}
