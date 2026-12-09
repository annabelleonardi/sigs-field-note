import { useEffect, useState } from 'react'
import { engine } from '../utils/synesthesia'

/** Temporary on-screen audio diagnostics (?audiodebug=1). Remove before submission. */
export default function AudioDebug() {
  const [state, setState] = useState(engine.debugState())
  const [toneHeard, setToneHeard] = useState<'?' | 'yes' | 'no'>('?')

  useEffect(() => {
    const timer = window.setInterval(() => setState(engine.debugState()), 300)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div className="fixed bottom-16 left-2 z-50 rounded-lg border border-[#E5E0D6] bg-white/95 p-2 font-mono text-[10px] leading-relaxed shadow-lg">
      <div className="mb-1 font-semibold">AUDIO DEBUG</div>
      <div>ctx.state: <b>{state.ctxState}</b></div>
      <div>isLive: <b>{String(state.isLive)}</b></div>
      <div className="mt-1 flex gap-1">
        <button onClick={() => engine.debugTone()} className="rounded border border-[#E5E0D6] bg-[#FAF8F4] px-2 py-1">
          测试音
        </button>
        <button onClick={() => { void engine.unlock(); engine.playChord(1) }} className="rounded border border-[#E5E0D6] bg-[#FAF8F4] px-2 py-1">
          图内和弦
        </button>
      </div>
      <div className="mt-1 text-[#6E6A61]">测试音后你能听到 440Hz 哔声吗？</div>
      <div className="mt-0.5 flex gap-1">
        <button onClick={() => setToneHeard('yes')} className={`rounded border px-2 py-0.5 ${toneHeard === 'yes' ? 'border-accent bg-accent text-white' : 'border-[#E5E0D6]'}`}>听到</button>
        <button onClick={() => setToneHeard('no')} className={`rounded border px-2 py-0.5 ${toneHeard === 'no' ? 'border-accent bg-accent text-white' : 'border-[#E5E0D6]'}`}>没听到</button>
      </div>
    </div>
  )
}
