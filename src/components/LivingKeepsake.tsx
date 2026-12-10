import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, CloudFog, Download, Bookmark, Pause, Play, Sparkles, Sunrise } from 'lucide-react'
import LivingPostcardCanvas from './LivingPostcardCanvas'
import { engine, scaleNotesByName, VIBE_ATMOS, type AtmosId, type ColorMusic } from '../utils/synesthesia'
import { initialHometown, rememberHometown } from '../utils/profile'
import { sharedMemoryUrl } from '../utils/memory'
import { renderPostcard, downloadPostcard } from '../utils/postcard'
import { MAJORS, VIBES, arrangementTempo, majorById, scaleLabel, vibeById, zoneById, type SaveResult, type MajorId, type MemoryCard, type VibeId } from '../data/echoes'

interface KeepsakeProps {
  card: MemoryCard
  img: HTMLImageElement | null
  lang: 'zh' | 'en'
  onClose: () => void
  onViewPalace: () => void
  returnToPalace: boolean
  onPerspectiveChange: (major: MajorId, vibe: VibeId) => void
  onSaveMemory: (card: MemoryCard) => SaveResult
}

export default function LivingKeepsake({ card, img, lang, onClose, onViewPalace, returnToPalace, onSaveMemory, onPerspectiveChange }: KeepsakeProps) {
  const [playing, setPlaying] = useState(true)
  const [atmos, setAtmos] = useState(() => atmosphereFor(card.vibe, card.atmospheres))
  const [autoAtmos, setAutoAtmos] = useState<AtmosId[]>(() => card.atmospheres === undefined ? VIBE_ATMOS[card.vibe] : [])
  const announced = useRef(false)
  const audioSession = useRef<{ playing: boolean; atmos: Record<AtmosId, boolean> } | null>(null)
  const [note, setNote] = useState(card.note)
  const [hometown, setHometown] = useState(() => initialHometown(card))
  const [saved, setSaved] = useState<SaveResult | null>(null)
  const [copied, setCopied] = useState(false)
  const [hasPlayed, setHasPlayed] = useState(false)

  const music: ColorMusic = useMemo(
    () => ({
      swatches: card.palette,
      scaleName: card.scaleName,
      scaleNotes: scaleNotesByName(card.scaleName),
      bpm: card.bpm,
      warmth: card.warmth,
      brightness: 0.5,
    }),
    [card],
  )

  const t = (cn: string, en: string) => (lang === 'zh' ? cn : en)
  const major = majorById(card.major)
  const zone = zoneById(card.zone)
  const vibe = vibeById(card.vibe)
  const tempo = arrangementTempo(card.bpm, card.vibe)

  useEffect(() => {
    const session = { playing, atmos }
    const ids = ['mist', 'golden', 'rain'] as const
    let confirmation: number | undefined
    audioSession.current = session
    void engine.unlock().then(() => {
      if (audioSession.current !== session) return
      engine.configure(music, card.major, { seed: card.seed, vibe: card.vibe, energy: card.ambientRecorded ? card.ambient : undefined })
      if (session.playing) engine.startAmbient()
      if (!announced.current) {
        announced.current = true
        engine.playChime(0, 0.7)
        confirmation = window.setTimeout(() => engine.playChime(2, 0.5), 180)
      }
      for (const id of ids) engine.setAtmosphere(id, session.atmos[id])
    })
    return () => {
      audioSession.current = null
      window.clearTimeout(confirmation)
      engine.cancelChord()
      for (const id of ids) engine.setAtmosphere(id, false)
      engine.stopAmbient()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [music, card.major, card.vibe, card.seed, card.ambientRecorded, card.ambient])

  const changePerspective = (nextMajor: MajorId, nextVibe: VibeId) => {
    if (nextMajor === card.major && nextVibe === card.vibe) return
    if (nextVibe !== card.vibe) {
      setAtmos(atmosphereFor(nextVibe))
      setAutoAtmos(VIBE_ATMOS[nextVibe])
    }
    setSaved(null)
    onPerspectiveChange(nextMajor, nextVibe)
  }

  const togglePlay = () => {
    const session = audioSession.current
    if (!session) return
    session.playing = !session.playing
    setPlaying(session.playing)
    if (!session.playing) {
      engine.stopAmbient()
      return
    }
    void engine.unlock().then(() => {
      if (audioSession.current !== session || !session.playing) return
      engine.startAmbient()
    })
  }

  const toggleAtmos = (id: AtmosId) => {
    const session = audioSession.current
    if (!session) return
    const next = !session.atmos[id]
    session.atmos = { ...session.atmos, [id]: next }
    setAtmos(session.atmos)
    setAutoAtmos((layers) => layers.filter((layer) => layer !== id))
    setSaved(null)
    void engine.unlock().then(() => {
      if (audioSession.current === session && session.atmos[id] === next) engine.setAtmosphere(id, next)
    })
  }

  const updatedCard = (): MemoryCard => ({ ...card, note: note.trim(), hometown: hometown.trim(), atmospheres: (Object.keys(atmos) as AtmosId[]).filter((id) => atmos[id]) })

  const savePng = () => {
    const c = updatedCard()
    if (saved === null) {
      const result = onSaveMemory(c)
      setSaved(result)
    }
    const png = renderPostcard(c, img, lang)
    const filename = `sigs-fieldnote-${card.scaleName.replace(/\s/g, '')}-${new Date(card.createdAt).toISOString().slice(0, 10)}.png`
    void (async () => {
      try {
        const blob = await (await fetch(png)).blob()
        const file = new File([blob], filename, { type: 'image/png' })
        if ('ontouchstart' in window && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: '清深拾光' })
          rememberHometown(c)
          return
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
      downloadPostcard(png, filename)
      rememberHometown(c)
    })()
  }

  const shareUrl = sharedMemoryUrl(updatedCard())
  const save = () => {
    if (card.legacyPreview) return
    const memory = updatedCard()
    const result = onSaveMemory(memory)
    if (result !== 'failed') rememberHometown(memory)
    setSaved(result)
  }

  const pluck = (degree: number, velocity: number) => {
    if (!hasPlayed) setHasPlayed(true)
    const session = audioSession.current
    if (!session) return
    if (engine.isLive()) {
      engine.playChime(degree, velocity)
    } else {
      void engine.unlock().then(() => {
        if (audioSession.current === session) engine.playChime(degree, velocity)
      })
    }
  }

  const ATMO: { id: 'mist' | 'golden' | 'rain'; cn: string; en: string; icon: typeof CloudFog }[] = [
    { id: 'mist', cn: '晨雾', en: 'Mist', icon: CloudFog },
    { id: 'golden', cn: '落日', en: 'Golden', icon: Sunrise },
    { id: 'rain', cn: '夜雨', en: 'Night Rain', icon: Sparkles },
  ]

  return (
    <div className="fade-in mx-auto flex h-full flex-col bg-ink lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)] lg:gap-8 lg:bg-paper lg:px-10 lg:py-7">
      {/* full-bleed living canvas */}
      <div className="relative min-h-0 flex-1 lg:overflow-hidden lg:rounded-sm">
        <LivingPostcardCanvas img={img} major={major.particles} music={music} colors={card.palette} atmos={atmos} onPluck={pluck} />
        <div aria-hidden={hasPlayed} className={`pointer-events-none absolute inset-x-4 bottom-10 z-10 flex justify-center transition-opacity duration-500 ${hasPlayed ? 'opacity-0' : 'opacity-100'}`}>
          <p className="rounded-full bg-ink/80 px-4 py-2 text-center font-serif text-sm text-white">
            {t('轻触或拖动照片，让色彩发出声音。', 'Touch or drag the photograph to hear its colors.')}
          </p>
        </div>
        <button
          onClick={onClose}
          className="tactile absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1.5 text-[11px] text-white backdrop-blur-sm"
        >
          <ArrowLeft size={13} />
          {returnToPalace ? t('返回记忆宫殿', 'Memory Palace') : t('返回炼金室', 'Studio')}
        </button>
        <div className="absolute right-3 top-3 rounded-full bg-black/35 px-3 py-1.5 font-mono text-[10px] tabular-nums text-white backdrop-blur-sm">
          {scaleLabel(card.scaleName)} · {tempo} BPM
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 font-mono text-[11px] tracking-[0.18em] text-white/70">
          {t(major.physicsCN, major.physicsEN).toUpperCase()} · DRAG TO PLAY
        </div>
      </div>

      {/* control sheet */}
      <div className="scroll-thin max-h-[46%] overflow-y-auto rounded-t-3xl border-t border-cardline bg-paper px-5 pb-5 pt-4 max-sm:scroll-pb-[env(safe-area-inset-bottom)] max-sm:pb-[calc(1.25rem+env(safe-area-inset-bottom))] lg:max-h-none lg:rounded-none lg:border-l lg:border-t-0 lg:pl-6 lg:pr-0">
        <h1 className="mb-2 hidden font-serif text-3xl font-semibold lg:block">{t(zone.cn, zone.en)}</h1>
        <p className="mb-5 hidden text-sm text-muted lg:block">{t('在照片上演奏，然后为此刻留下一句话。', 'Play the photograph, then leave a line for this moment.')}</p>
        {/* synesthesia strip */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {card.palette.slice(0, 3).map((hex, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <span className="h-8 w-8 rounded-full border border-cardline" style={{ background: hex }} />
                <span className="font-mono text-[10px] text-muted">{hex.toUpperCase()}</span>
              </div>
            ))}
            <div className="ml-1 leading-tight">
              <div className="font-mono text-[11px] font-bold tabular-nums">
                {scaleLabel(card.scaleName)} · {tempo} BPM
              </div>
              <div className="text-[11px] text-muted">
                {t('暖度', 'Warmth')} {Math.round(card.warmth * 100)}% · {t(zone.cn, zone.en)} · {t(vibe.cn, vibe.en)}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <label className="grid gap-1 text-xs text-muted">
            {t('我的学科', 'My discipline')}
            <select value={card.major} onChange={(event) => changePerspective(event.target.value as MajorId, card.vibe)} className="min-w-0 rounded-lg border border-cardline bg-white px-2 py-2.5 text-sm text-ink">
              {MAJORS.map((choice) => <option key={choice.id} value={choice.id}>{t(choice.cn, choice.en)}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs text-muted">
            {t('此刻心境', 'Mood')}
            <select value={card.vibe} onChange={(event) => changePerspective(card.major, event.target.value as VibeId)} className="min-w-0 rounded-lg border border-cardline bg-white px-2 py-2.5 text-sm text-ink">
              {VIBES.map((choice) => <option key={choice.id} value={choice.id}>{t(choice.cn, choice.en)}</option>)}
            </select>
          </label>
        </div>

        {/* audio controls */}
        <div className="mt-3 flex gap-2">
          <button
            onClick={togglePlay}
            className="tactile flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-cardline bg-white py-2.5 text-[12px] font-semibold"
          >
            {playing ? <Pause size={14} className="text-accent" /> : <Play size={14} className="text-accent" />}
            {playing ? t('暂停环境声', 'Pause') : t('播放环境声', 'Play')}
          </button>
          {ATMO.map((a) => {
            const auto = atmos[a.id] && autoAtmos.includes(a.id)
            const style = auto
              ? 'border-accent/30 bg-accent/10 text-ink'
              : atmos[a.id] ? 'border-accent bg-accent text-white' : 'border-cardline bg-white text-muted'
            return (
              <button
                key={a.id}
                onClick={() => toggleAtmos(a.id)}
                aria-pressed={atmos[a.id]}
                aria-describedby={auto ? 'mood-linked-atmospheres' : undefined}
                className={`tactile flex flex-1 items-center justify-center gap-1 rounded-xl border py-2.5 text-[11px] ${style}`}
              >
                <a.icon size={13} />
                {t(a.cn, a.en)}
                {auto && <span aria-hidden="true" className="size-1 shrink-0 rounded-full bg-accent" />}
              </button>
            )
          })}
        </div>
        {autoAtmos.length > 0 && (
          <p id="mood-linked-atmospheres" className="mt-1.5 text-[11px] text-muted">
            {t('· 心境联动', '· Linked to mood')}
          </p>
        )}

        {/* reflection */}
        <div className="mt-3 space-y-2">
          <input
            value={note}
            onChange={(e) => { setNote(e.target.value); setSaved(null) }}
            maxLength={48}
            placeholder={t('写下一句此刻…', 'One line for this moment…')}
            className="w-full rounded-xl border border-cardline bg-white px-3.5 py-2.5 font-serif text-[13px] outline-none placeholder:text-muted/60 focus:border-accent"
          />
          <input
            value={hometown}
            onChange={(e) => { setHometown(e.target.value); setSaved(null) }}
            maxLength={24}
            placeholder={t('家乡（可选）', 'Hometown (optional)')}
            className="w-full rounded-xl border border-cardline bg-white px-3.5 py-2.5 font-mono text-[12px] outline-none placeholder:text-muted/60 focus:border-accent"
          />
        </div>

        <div className="mt-4 grid gap-2">
          {!card.legacyPreview && <button onClick={save} className="tactile flex items-center justify-center gap-2 rounded-xl bg-heritage px-3 py-3 text-sm font-semibold text-white">
            <Bookmark size={16} />{t('保存这段会响的记忆', 'Save living memory')}
          </button>}
          {saved && <p role="status" className="text-sm text-muted">
            {saved === 'failed' ? t('无法写入此浏览器。请保留此页并重试。', 'Could not write to this browser. Keep this view open and try again.')
              : saved === 'thumbnails' ? t('记忆已保存。空间不足，照片以缩略图保存。', 'Memory saved with smaller photos because browser storage is full.')
              : t('记忆已保存至此浏览器。', 'Memory saved in this browser.')}
          </p>}
          {saved && saved !== 'failed' && <button onClick={onViewPalace} className="text-left text-sm font-semibold text-heritage">{t('在记忆宫殿中查看', 'View in Memory Palace')}</button>}
          <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1 text-sm text-muted">
            {img && <button onClick={savePng} className="flex min-h-10 items-center gap-2"><Download size={14} />{t('下载明信片 PNG', 'Download postcard PNG')}</button>}
            {shareUrl && <button onClick={() => void navigator.clipboard?.writeText(shareUrl).then(() => setCopied(true), () => setCopied(false))} className="min-h-10 text-heritage">{copied ? t('已复制链接', 'Link copied') : t('复制预设声景链接', 'Copy preset soundscape link')}</button>}
          </div>
          {shareUrl && <input aria-label={t('预设声景链接', 'Preset soundscape link')} className="w-full rounded-lg border border-cardline px-2 py-2 text-xs" value={shareUrl} readOnly onFocus={(event) => event.target.select()} />}
          {card.legacyPreview && <p className="text-xs text-muted">{t('旧地图只保留了此记忆的部分声音设置。', 'This older map entry has only part of its original sound recipe.')}</p>}
        </div>
      </div>
    </div>
  )
}

function atmosphereFor(vibe: VibeId, saved?: AtmosId[]): Record<AtmosId, boolean> {
  const layers = saved ?? VIBE_ATMOS[vibe]
  return { mist: layers.includes('mist'), golden: layers.includes('golden'), rain: layers.includes('rain') }
}
