import { useEffect, useState } from 'react'
import { engine } from '../utils/synesthesia'

/** 440Hz WAV beep played via an <audio> element — the same audio session YouTube uses,
 *  which IGNORES the iPhone silent switch (unlike Web Audio). */
function playElementTone(): void {
  const sr = 22050
  const n = Math.floor(sr * 0.8)
  const buf = new ArrayBuffer(44 + n * 2)
  const v = new DataView(buf)
  const ws = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  ws(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE')
  ws(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  ws(36, 'data'); v.setUint32(40, n * 2, true)
  const samples = new Int16Array(buf, 44)
  for (let i = 0; i < n; i++) samples[i] = Math.round(Math.sin(2 * Math.PI * 440 * i / sr) * 12000 * Math.min(1, (n - i) / 1600))
  const url = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
  const audio = new Audio(url)
  void audio.play().catch(() => {})
  audio.onended = () => URL.revokeObjectURL(url)
}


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
        <button onClick={() => playElementTone()} className="rounded border border-[#E5E0D6] bg-[#FAF8F4] px-2 py-1">
          元素音频
        </button>
        <button onClick={() => { void engine.unlock(); engine.playChord(1) }} className="rounded border border-[#E5E0D6] bg-[#FAF8F4] px-2 py-1">
          图内和弦
        </button>
      </div>
      <div className="mt-1 text-[#6E6A61]">测试音/元素音频后你能听到 440Hz 哔声吗？</div>
      <div className="mt-0.5 flex gap-1">
        <button onClick={() => setToneHeard('yes')} className={`rounded border px-2 py-0.5 ${toneHeard === 'yes' ? 'border-accent bg-accent text-white' : 'border-[#E5E0D6]'}`}>听到</button>
        <button onClick={() => setToneHeard('no')} className={`rounded border px-2 py-0.5 ${toneHeard === 'no' ? 'border-accent bg-accent text-white' : 'border-[#E5E0D6]'}`}>没听到</button>
      </div>
    </div>
  )
}
