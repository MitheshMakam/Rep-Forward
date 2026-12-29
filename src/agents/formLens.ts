// Pure pose geometry. Frames are analysed in the browser; nothing is uploaded.

export interface Point {
  x: number
  y: number
  z?: number
  visibility?: number
}

export type Move = 'squat' | 'pushup' | 'hinge'

export interface RepState {
  repCount: number
  phase: 'up' | 'down'
  smoothed: number | null
  lowest: number
}

export interface Analysis {
  state: RepState
  confidence: number
  angle: number
  metricLabel: string
  cue: string
  safetyAlert: string | null
}

export const initialRepState = (): RepState => ({ repCount: 0, phase: 'up', smoothed: null, lowest: 180 })

export function angleAt(a: Point, b: Point, c: Point): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y }
  const v2 = { x: c.x - b.x, y: c.y - b.y }
  const mag = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y)
  if (!mag) return 180
  const cos = Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y) / mag))
  return (Math.acos(cos) * 180) / Math.PI
}

// MediaPipe landmark indices, [left, right].
const L = { shoulder: [11, 12], elbow: [13, 14], wrist: [15, 16], hip: [23, 24], knee: [25, 26], ankle: [27, 28] }

const CONFIG: Record<Move, { joints: Array<keyof typeof L>; down: number; up: number; label: string }> = {
  squat: { joints: ['hip', 'knee', 'ankle'], down: 110, up: 155, label: 'Knee angle' },
  pushup: { joints: ['shoulder', 'elbow', 'wrist'], down: 100, up: 150, label: 'Elbow angle' },
  hinge: { joints: ['shoulder', 'hip', 'knee'], down: 115, up: 160, label: 'Hip angle' },
}

export function analyzeFrame(move: Move, lm: Point[], prev: RepState): Analysis {
  const cfg = CONFIG[move]
  const vis = (side: number) =>
    cfg.joints.reduce((t, j) => t + (lm[L[j][side]]?.visibility ?? 0), 0) / cfg.joints.length
  const side = vis(0) >= vis(1) ? 0 : 1
  const confidence = vis(side)
  const base = { confidence, metricLabel: cfg.label, safetyAlert: null }
  if (confidence < 0.5) {
    return { ...base, state: prev, angle: Math.round(prev.smoothed ?? 180), cue: 'Step back so your whole body is in view' }
  }
  const p = (j: keyof typeof L) => lm[L[j][side]]
  const rawAngle = angleAt(p(cfg.joints[0]), p(cfg.joints[1]), p(cfg.joints[2]))
  const angle = prev.smoothed === null ? rawAngle : prev.smoothed * 0.6 + rawAngle * 0.4
  const state: RepState = { ...prev, smoothed: angle, lowest: Math.min(prev.lowest, angle) }

  if (state.phase === 'up' && angle < cfg.down) state.phase = 'down'
  else if (state.phase === 'down' && angle > cfg.up) {
    state.phase = 'up'
    state.repCount += 1
    state.lowest = 180
  }

  // One cue at a time, most important first.
  let cue = 'Looking steady. Breathe out as you come up'
  if (move === 'squat') {
    const lean = Math.abs((Math.atan2(p('shoulder').x - p('hip').x, p('hip').y - p('shoulder').y) * 180) / Math.PI)
    if (lean > 50) cue = 'Lift your chest a little'
    else if (state.phase === 'up' && angle < 145) cue = 'Go a bit lower, only as far as comfortable'
  } else if (move === 'pushup') {
    if (angleAt(p('shoulder'), p('hip'), p('knee')) < 155) cue = 'Keep a straight line from shoulders to knees'
    else if (state.phase === 'up' && angle < 140) cue = 'Lower a bit more, only as far as comfortable'
  } else if (angleAt(p('hip'), p('knee'), p('ankle')) < 135) {
    cue = 'Send your hips back and keep knees only softly bent'
  }
  return { ...base, state, angle: Math.round(angle), cue }
}

/** Synthetic side-view skeleton for the demo mode, run through the same analysis. */
export function demoPose(move: Move, t: number): Point[] {
  const d = (1 - Math.cos(t * 2)) / 2 // 0 standing, 1 bottom
  const lm: Point[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }))
  const set = (j: keyof typeof L, x: number, y: number) => {
    lm[L[j][0]] = { x, y, visibility: 0.99 }
    lm[L[j][1]] = { x: x + 0.015, y: y + 0.005, visibility: 0.9 }
  }
  if (move === 'squat') {
    set('ankle', 0.52, 0.9)
    set('knee', 0.52 + 0.14 * d, 0.7 + 0.02 * d)
    set('hip', 0.52 - 0.1 * d, 0.5 + 0.21 * d)
    set('shoulder', 0.52 + 0.04 * d, 0.24 + 0.22 * d)
    set('elbow', 0.55 + 0.1 * d, 0.38 + 0.12 * d)
    set('wrist', 0.56 + 0.2 * d, 0.5)
  } else if (move === 'pushup') {
    set('ankle', 0.12, 0.82)
    set('knee', 0.3, 0.76 + 0.025 * d)
    set('hip', 0.48, 0.7 + 0.05 * d)
    set('shoulder', 0.74, 0.6 + 0.14 * d)
    set('elbow', 0.74 - 0.13 * d, 0.71 + 0.05 * d)
    set('wrist', 0.75, 0.83)
  } else {
    set('ankle', 0.5, 0.9)
    set('knee', 0.52, 0.7)
    set('hip', 0.5 - 0.1 * d, 0.5 + 0.03 * d)
    set('shoulder', 0.5 + 0.17 * d, 0.24 + 0.23 * d)
    set('elbow', 0.51 + 0.18 * d, 0.38 + 0.22 * d)
    set('wrist', 0.52 + 0.18 * d, 0.5 + 0.24 * d)
  }
  return lm
}

export const SKELETON: Array<[number, number]> = [
  [11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
]
