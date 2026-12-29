import { useState } from 'react'
import { exerciseById } from '../../agents/coachNova'
import { Sheet } from '../../ui/Sheet'

export function SetupCueSheet({ exerciseId, onClose }: { exerciseId: string; onClose: () => void }) {
  const ex = exerciseById(exerciseId)!
  const [imgOk, setImgOk] = useState(true)
  return (
    <Sheet title={ex.name} onClose={onClose}>
      {ex.imageUrl && imgOk && (
        <img src={ex.imageUrl} alt={`Illustration of ${ex.name}`} onError={() => setImgOk(false)}
          style={{ width: '100%', borderRadius: 14, border: '1px solid var(--border-card)' }} />
      )}
      <div className="card"><h3 className="h3 lime">Before you start</h3><p>{ex.setupCue}</p></div>
      <div className="card"><h3 className="h3">Stay safe</h3><p className="muted">{ex.safetyCue} Stop on pain or discomfort.</p></div>
      <ol className="stack" style={{ listStyle: 'decimal', paddingLeft: 20, gap: 8 }}>
        {ex.instructions.map((line, i) => <li key={i} className="muted">{line}</li>)}
      </ol>
    </Sheet>
  )
}
