import { useEffect, useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Boxes, Brush, Building2, Camera, Check, Dna, Gem, Globe, Leaf, Loader2, Mic, Sparkles, Waves } from 'lucide-react'
import { PRESETS, resolvePresetImage, type ScenePreset } from '../utils/presets'
import { analyzePhoto, captureAmbientEnergy, engine, VIBE_ATMOS, type AtmosId } from '../utils/synesthesia'
import { loadImageFromSrc } from '../utils/presets'
import { MAJORS, VIBES, ZONES, majorById, type MajorId, type VibeId, type ZoneId } from '../data/echoes'

export interface CaptureDraftInput {
  img: HTMLImageElement
  photoSrc: string
  zone: ZoneId
  major: MajorId
  vibe: VibeId
  ambient: number | null
}

interface CaptureProps {
  lang: 'zh' | 'en'
  visible: boolean
  onAlchemize: (draft: CaptureDraftInput) => void
}

export default function CaptureTab({ lang, visible, onAlchemize }: CaptureProps) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [zone, setZone] = useState<ZoneId>('dasha')
  const [major, setMajor] = useState<MajorId>('ai')
  const [vibe, setVibe] = useState<VibeId>('focus')
  // chip highlight waits for the judge's own tap — defaults stay visually quiet
  const [majorTouched, setMajorTouched] = useState(false)
  const [vibeTouched, setVibeTouched] = useState(false)
  const [presetBusy, setPresetBusy] = useState<string | null>(null)
  const [micState, setMicState] = useState<'idle' | 'request' | 'rec' | 'done' | 'denied'>('idle')
  const [micLevel, setMicLevel] = useState<number | null>(null)
  const [micProgress, setMicProgress] = useState(0)
  // preset thumbnails fall back to the generated atmospheric photo if the
  // local .jpg hasn't been dropped into public/presets yet
  const [thumbFallbacks, setThumbFallbacks] = useState<Partial<Record<string, string>>>({})
  const [ceremony, setCeremony] = useState<{ palette: string[]; scaleName: string; bpm: number } | null>(null)
  const active = useRef(false)
  const previewRequest = useRef(0)
  const photoRequest = useRef(0)
  const recording = useRef<AbortController>()
  const [photoError, setPhotoError] = useState(false)
  const ceremonyTimer = useRef<number | undefined>(undefined)
  useEffect(() => {
    active.current = visible
    return () => {
      active.current = false
      previewRequest.current++
      recording.current?.abort()
      window.clearTimeout(ceremonyTimer.current)
    }
  }, [visible])

  const snapRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)

  const t = (cn: string, en: string) => (lang === 'zh' ? cn : en)

  const thumbFallback = (p: ScenePreset) => {
    if (thumbFallbacks[p.id]) return
    void resolvePresetImage(p).then((image) => {
      setThumbFallbacks((m) => ({ ...m, [p.id]: image.src }))
    })
  }

  const applyImage = (image: HTMLImageElement, zoneId: ZoneId) => {
    setImg(image)
    setZone(zoneId)
  }

  const choosePreset = async (p: ScenePreset) => {
    const request = ++photoRequest.current
    const preview = ++previewRequest.current
    setPresetBusy(p.id)
    setPhotoError(false)
    try {
      const image = await resolvePresetImage(p)
      if (request !== photoRequest.current) return
      applyImage(image, p.zone)
      if (!active.current || preview !== previewRequest.current) return
      await engine.unlock()
      if (!active.current || preview !== previewRequest.current) return
      engine.configure(analyzePhoto(image, major), major)
      engine.playChord()
    } catch {
      if (request === photoRequest.current) setPhotoError(true)
    } finally {
      if (request === photoRequest.current) setPresetBusy(null)
    }
  }

  useEffect(() => {
    const request = photoRequest.current
    const preset = PRESETS[0]
    void resolvePresetImage(preset).then((image) => {
      if (request === photoRequest.current) setImg(image)
    }).catch(() => {
      if (request === photoRequest.current) setPhotoError(true)
    })
  }, [])

  const handleSnap = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const request = ++photoRequest.current
    previewRequest.current++
    setPresetBusy(null)
    setPhotoError(false)
    try {
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      const image = await loadImageFromSrc(url)
      if (request === photoRequest.current) setImg(image)
    } catch {
      if (request === photoRequest.current) setPhotoError(true)
    }
  }

  const captureSound = async () => {
    if (recording.current) return
    const request = new AbortController()
    recording.current = request
    setMicState('request')
    setMicProgress(0)
    const res = await captureAmbientEnergy((p) => {
      if (request.signal.aborted) return
      setMicState('rec')
      setMicProgress(p)
    }, request.signal)
    recording.current = undefined
    if (request.signal.aborted) {
      setMicState(micLevel === null ? 'idle' : 'done')
    } else if (res.ok) {
      setMicLevel(res.level)
      setMicState('done')
    } else {
      setMicState('denied')
    }
  }

  // major chips act as an instrument sampler: one audibly distinct note per tap
  const sampleMajor = (m: MajorId) => {
    setMajor(m)
    setMajorTouched(true)
    const request = ++previewRequest.current
    void engine.unlock().then(() => {
      if (!active.current || request !== previewRequest.current) return
      engine.configure({ swatches: [], scaleName: 'Dmaj9', scaleNotes: [62, 64, 66], bpm: 72, warmth: 0.5, brightness: 0.5 }, m)
      engine.playChime(2, 0.6)
    })
  }

  // alchemize ceremony: 700ms palette-merge overlay, then crossfade into the keepsake
  const handleAlchemize = () => {
    if (!ready || !img || ceremony) return
    previewRequest.current++
    engine.cancelChord()
    void engine.unlock()
    const music = analyzePhoto(img, major)
    setCeremony({ palette: music.swatches, scaleName: music.scaleName, bpm: music.bpm })
    ceremonyTimer.current = window.setTimeout(() => {
      onAlchemize({ img, photoSrc: img.src, zone, major, vibe, ambient: micLevel })
      setCeremony(null)
    }, 700)
  }

  const ready = img !== null

  return (
    <div className="scroll-thin paper-grain flex h-full flex-col overflow-y-auto [&>*]:shrink-0">
      {/* one-line title */}
      <div className="px-5 pt-6 pb-1">
        <h1 className="flex min-w-0 items-baseline gap-2 whitespace-nowrap">
          <span className="font-serif text-[26px] font-bold leading-none tracking-wide">清深拾光</span>
          <span className="truncate font-mono text-[11px] font-medium tracking-[0.22em] text-ink">SIGS FIELD-NOTE</span>
        </h1>
        <div className="mt-1.5 font-mono text-[10px] tracking-[0.18em] text-muted">EST. 2001 · 清深 25</div>
      </div>

      {/* preset carousel — the content IS the canvas */}
      <div className="relative mt-3">
        <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1">
          {/* spacers let the first/last card center under snap-center */}
          <span className="w-[11%] shrink-0" aria-hidden />
          {PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => choosePreset(p)}
              disabled={presetBusy !== null}
              className={`tactile relative h-[300px] w-[78%] shrink-0 snap-center overflow-hidden rounded-xl border-2 ${
                zone === p.zone ? 'border-accent' : 'border-transparent'
              }`}
            >
              <img
                src={thumbFallbacks[p.id] ?? p.src}
                alt={t(p.cn, p.en)}
                draggable={false}
                className="h-full w-full object-cover"
                style={p.softTone ? { filter: 'saturate(0.85) sepia(0.08)' } : undefined}
                onError={() => thumbFallback(p)}
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-3 pt-9 pb-2.5 text-left">
                <span className="block truncate text-[12px] font-semibold text-white">{t(p.cn, p.en)}</span>
              </span>
              {presetBusy === p.id && <span className="absolute inset-0 animate-pulse bg-black/25" />}
            </button>
          ))}
          <span className="w-[11%] shrink-0" aria-hidden />
        </div>
      </div>
      <div className="mx-4 mt-3 space-y-3 border-b border-cardline pb-4 text-[13px]">
        <div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => snapRef.current?.click()} className="tactile flex min-h-10 items-center gap-2 rounded-lg border border-cardline bg-white px-3">
              <Camera size={15} />{t('上传照片', 'Upload a photo')}
            </button>
            <button onClick={() => cameraRef.current?.click()} className="tactile flex min-h-10 items-center gap-2 rounded-lg border border-cardline bg-white px-3 lg:hidden">
              {t('拍摄照片', 'Take a photo')}
            </button>
          </div>
          <p className="mt-1.5 text-[12px] text-muted">{t('可直接使用校园预设，也可加入自己的照片。', 'Use a campus preset or bring a photo of your own.')}</p>
          {photoError && <p role="status">{t('无法打开照片，请尝试其他照片。', 'Could not open the photo. Try another image.')}</p>}
        </div>
        <div>
          <button onClick={() => void captureSound()} disabled={micState === 'request' || micState === 'rec'} className="tactile flex min-h-10 items-center gap-2 rounded-lg border border-cardline bg-white px-3 disabled:opacity-60">
            {micState === 'rec' || micState === 'request' ? <Loader2 size={15} className="animate-spin" /> : micState === 'done' ? <Check size={15} /> : <Mic size={15} />}
            {micState === 'request' ? t('等待麦克风授权', 'Waiting for microphone') : micState === 'rec' ? t('正在录制', 'Recording') + ` · ${Math.round(micProgress * 100)}%` : micState === 'done' ? t('重新录制环境声', 'Record ambience again') : t('录制 3 秒环境声（可选）', 'Record 3 seconds of ambience (optional)')}
          </button>
          <p role="status" className="mt-1.5 text-[12px] text-muted">
            {micState === 'request' ? t('请在浏览器中选择是否允许。', 'Choose whether to allow microphone access in your browser.') :
              micState === 'rec' ? t('正在测量这段环境的声音强度。', 'Measuring the sound level around you.') :
              micState === 'done' ? t('录制完成，仅保留声音强度。', 'Recording complete. Only the sound level is kept.') :
              micState === 'denied' ? t('麦克风不可用，仍可继续创作。', 'Microphone unavailable. You can still make a keepsake.') :
              t('用周围的声音强度改变声景，不保存录音。', 'Use the sound level around you to shape the music. No audio is saved.')}
          </p>
        </div>
      </div>
      <input ref={snapRef} type="file" accept="image/*" className="hidden" onChange={handleSnap} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleSnap} />

      {/* majors rail */}
      <div className="no-scrollbar mt-6 flex snap-x gap-2 overflow-x-auto px-4 py-2">
        {MAJORS.map((m) => (
          <button
            key={m.id}
            onClick={() => sampleMajor(m.id)}
            style={{ minHeight: 40 }}
            className={`tactile shrink-0 snap-start whitespace-nowrap rounded-full border px-3 py-2 text-[12px] font-medium ${
              majorTouched && major === m.id ? 'border-accent bg-accent text-white' : 'border-cardline bg-white text-muted'
            }`}
          >
            {t(m.cn, m.en)}
          </button>
        ))}
      </div>

      {/* signature preview badge — content, not chrome */}
      <div className="mx-4 mt-2 flex items-center gap-3 rounded-xl border border-cardline bg-white px-3 py-2.5">
        <span
          className="shimmer flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
          style={{ background: `${paletteFor(major)}22` }}
        >
          {(() => {
            const Icon = glyphFor(major)
            return <Icon size={16} className="text-ink" />
          })()}
        </span>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[11px] font-semibold">
            {t(majorById(major).physicsCN, majorById(major).physicsEN)}
          </div>
          <div className="mt-0.5 truncate text-[11px] text-muted">
            {t('音色签名', 'Timbre')} · {t(majorById(major).timbreCN, majorById(major).timbreEN)}
          </div>
          <div className="mt-1 truncate font-mono text-[11px] tracking-wide text-muted/80">
            {t('氛围', 'Mood layer')} ·{' '}
            {(VIBE_ATMOS[vibe] as AtmosId[])
              .map((id) => ATMOS_LABEL[id])
              .map((label) => t(label[0], label[1]))
              .join(' + ')}
          </div>
        </div>
      </div>

      {/* vibes rail */}
      <div className="no-scrollbar mt-4 flex snap-x gap-2 overflow-x-auto px-4 py-2">
        {VIBES.map((v) => (
          <button
            key={v.id}
            onClick={() => {
              setVibe(v.id)
              setVibeTouched(true)
            }}
            style={{ minHeight: 40 }}
            className={`tactile shrink-0 snap-start whitespace-nowrap rounded-full border px-3 py-2 text-[12px] ${
              vibeTouched && vibe === v.id ? 'border-accent bg-accent text-white' : 'border-cardline bg-white text-muted'
            }`}
          >
            {t(v.cn, v.en)}
          </button>
        ))}
      </div>

      {/* zone rail — where this memory belongs on campus */}
      <div className="no-scrollbar mt-2 flex snap-x gap-2 overflow-x-auto px-4 py-2">
        {ZONES.map((z) => (
          <button
            key={z.id}
            onClick={() => setZone(z.id)}
            style={{ minHeight: 40 }}
            className={`tactile shrink-0 snap-start whitespace-nowrap rounded-full border px-3 py-2 text-[12px] ${
              zone === z.id ? 'border-accent bg-accent text-white' : 'border-cardline bg-white text-muted'
            }`}
          >
            {t(z.cn, z.en)}
          </button>
        ))}
      </div>

      {/* sticky CTA — pinned above the tab bar; hidden entirely if no image exists */}
      {img && (
        <div className="sticky bottom-0 z-20 mt-auto border-t border-cardline bg-paper/90 px-4 pb-3 pt-3 backdrop-blur-sm">
          <button
            onClick={handleAlchemize}
            className="tactile flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-4 font-serif text-[15px] font-bold tracking-wide text-white shadow-[0_10px_24px_-8px_rgba(224,90,43,0.55)]"
          >
            <Sparkles size={18} />
            {t('炼成声景明信片', 'Alchemize Memory')}
          </button>
        </div>
      )}

      {/* alchemize ceremony: palette merges, scale fades in, crossfade to keepsake */}
      {ceremony && (
        <div className="ceremony-overlay absolute inset-0 z-40 flex flex-col items-center justify-center gap-6 bg-paper">
          <div className="relative flex h-28 w-28 items-center justify-center">
            {ceremony.palette.slice(0, 3).map((hex, i) => (
              <span
                key={i}
                className="ceremony-dot h-4 w-4 rounded-full"
                style={{
                  background: hex,
                  ['--dx' as string]: `${[-46, 46, 0][i]}px`,
                  ['--dy' as string]: `${[-30, -22, 44][i]}px`,
                  animationDelay: `${i * 90}ms`,
                }}
              />
            ))}
            <span className="ceremony-pulse absolute h-12 w-12 rounded-full border-2 border-accent" />
          </div>
          <div className="ceremony-fade text-center">
            <div className="font-mono text-[13px] font-bold tabular-nums text-ink">
              {ceremony.scaleName} · {ceremony.bpm} BPM
            </div>
            <div className="mt-1 text-[11px] text-muted">{t('正在炼成声景明信片…', 'Alchemizing your keepsake…')}</div>
          </div>
        </div>
      )}
    </div>
  )
}

const ATMOS_LABEL: Record<AtmosId, [string, string]> = {
  mist: ['晨雾', 'Mist'],
  golden: ['落日', 'Golden'],
  rain: ['夜雨', 'Night Rain'],
}

function paletteFor(m: MajorId): string {
  return { ai: '#4A90D9', marine: '#3E7A9E', design: '#E05A2B', materials: '#8A6D3B', env: '#4E7A4E', bio: '#B8637A', habitat: '#5A7291', global: '#C99A2C' }[m]
}

function glyphFor(m: MajorId): LucideIcon {
  return { ai: Boxes, marine: Waves, design: Brush, materials: Gem, env: Leaf, bio: Dna, habitat: Building2, global: Globe }[m]
}
