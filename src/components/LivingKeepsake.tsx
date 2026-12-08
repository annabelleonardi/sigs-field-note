import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, CloudFog, Download, MapPin, Pause, Play, Sparkles, Sunrise } from 'lucide-react'
import LivingPostcardCanvas from './LivingPostcardCanvas'
import { engine, scaleNotesByName, VIBE_ATMOS, type AtmosId, type ColorMusic } from '../utils/synesthesia'
import { renderPostcard, downloadPostcard } from '../utils/postcard'
import { MAJORS, VIBES, arrangementTempo, majorById, scaleLabel, vibeById, zoneById, type EchoPin, type MajorId, type MemoryCard, type VibeId } from '../data/echoes'

interface KeepsakeProps {
  card: MemoryCard
  img: HTMLImageElement | null
  lang: 'zh' | 'en'
  onClose: () => void
  onPinToMap: (pin: EchoPin, card: MemoryCard) => void
  onPerspectiveChange: (major: MajorId, vibe: VibeId) => void
  onSaveArchive: (card: MemoryCard) => void
}

export default function LivingKeepsake({ card, img, lang, onClose, onPinToMap, onSaveArchive, onPerspectiveChange }: KeepsakeProps) {
  const [playing, setPlaying] = useState(true)
  const [atmos, setAtmos] = useState(() => atmosphereFor(card.vibe))
  const announced = useRef(false)
  const audioSession = useRef<{ playing: boolean; atmos: Record<AtmosId, boolean> } | null>(null)
  const [note, setNote] = useState(card.note)
  const [hometown, setHometown] = useState(card.hometown)
  const [saved, setSaved] = useState(false)
  const [pinned, setPinned] = useState(false)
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
    if (nextVibe !== card.vibe) setAtmos(atmosphereFor(nextVibe))
    setSaved(false)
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
    void engine.unlock().then(() => {
      if (audioSession.current === session && session.atmos[id] === next) engine.setAtmosphere(id, next)
    })
  }

  const updatedCard = (): MemoryCard => ({ ...card, note: note.trim(), hometown: hometown.trim() })

  const savePng = () => {
    const c = updatedCard()
    const png = renderPostcard(c, img, lang)
    const filename = `sigs-fieldnote-${card.scaleName.replace(/\s/g, '')}-${new Date(card.createdAt).toISOString().slice(0, 10)}.png`
    const confirmSaved = () => {
      setSaved(true)
      window.setTimeout(() => setSaved(false), 2400)
    }
    void (async () => {
      try {
        // iOS-proof path: share sheet when a PNG file can be shared on touch devices
        const blob = await (await fetch(png)).blob()
        const file = new File([blob], filename, { type: 'image/png' })
        const isTouch = typeof window !== 'undefined' && 'ontouchstart' in window
        if (isTouch && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: '清深拾光' })
          onSaveArchive(c)
          confirmSaved()
          return
        }
      } catch {
        /* share unavailable/cancelled — fall through to classic download */
      }
      downloadPostcard(png, filename)
      onSaveArchive(c)
      confirmSaved()
    })()
  }

  const pinToMap = () => {
    const c = updatedCard()
    const pin: EchoPin = {
      id: `user-${c.id}`,
      name: lang === 'zh' ? '我 · 拾光者' : 'Me · Field-Noter',
      hometown: hometown.trim(),
      major: c.major,
      zone: c.zone,
      note: c.note || (lang === 'zh' ? '（这条频率还没有留言）' : '(this frequency is still blank)'),
      culturalCN: `${zone.cn}·${major.cn}：${vibe.cn}的${scaleLabel(card.scaleName)}，在这里留下了一段校园声景。`,
      culturalEN: `${zone.en} · ${major.en}: a ${vibe.en} moment at ${scaleLabel(card.scaleName)}, a soundscape inspired by this campus scene.`,
      palette: c.palette,
      scaleName: c.scaleName,
      bpm: tempo,
      thumb: c.thumb,
      createdAt: c.createdAt,
      user: true,
    }
    setPinned(true)
    onPinToMap(pin, c)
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
          {t('返回炼金室', 'Studio')}
        </button>
        <div className="absolute right-3 top-3 rounded-full bg-black/35 px-3 py-1.5 font-mono text-[10px] tabular-nums text-white backdrop-blur-sm">
          {scaleLabel(card.scaleName)} · {tempo} BPM
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 font-mono text-[11px] tracking-[0.18em] text-white/70">
          {t(major.physicsCN, major.physicsEN).toUpperCase()} · DRAG TO PLAY
        </div>
      </div>

      {/* control sheet */}
      <div className="scroll-thin max-h-[46%] overflow-y-auto rounded-t-3xl border-t border-cardline bg-paper px-5 pb-5 pt-4 lg:max-h-none lg:rounded-none lg:border-l lg:border-t-0 lg:pl-6 lg:pr-0">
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
          {ATMO.map((a) => (
            <button
              key={a.id}
              onClick={() => toggleAtmos(a.id)}
              className={`tactile flex flex-1 items-center justify-center gap-1 rounded-xl border py-2.5 text-[11px] ${
                atmos[a.id] ? 'border-accent bg-accent text-white' : 'border-cardline bg-white text-muted'
              }`}
            >
              <a.icon size={13} />
              {t(a.cn, a.en)}
            </button>
          ))}
        </div>

        {/* reflection */}
        <div className="mt-3 space-y-2">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={48}
            placeholder={t('写下一句此刻…', 'One line for this moment…')}
            className="w-full rounded-xl border border-cardline bg-white px-3.5 py-2.5 font-serif text-[13px] outline-none placeholder:text-muted/60 focus:border-accent"
          />
          <input
            value={hometown}
            onChange={(e) => setHometown(e.target.value)}
            maxLength={24}
            placeholder={t('家乡（可选）', 'Hometown (optional)')}
            className="w-full rounded-xl border border-cardline bg-white px-3.5 py-2.5 font-mono text-[12px] outline-none placeholder:text-muted/60 focus:border-accent"
          />
        </div>

        {/* actions */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={pinToMap}
            className={`tactile flex items-center justify-center gap-1.5 rounded-xl py-3 text-[12px] font-semibold ${
              pinned ? 'border border-heritage bg-[#F5EAF7] text-heritage' : 'bg-heritage text-white'
            }`}
          >
            <MapPin size={14} />
            {pinned ? t('已投递声景地图', 'Pinned to Echo Map') : t('投递到清深声景地图', 'Pin to Echo Map')}
          </button>
          <button
            onClick={savePng}
            className={`tactile flex items-center justify-center gap-1.5 rounded-xl py-3 text-[12px] font-semibold ${
              saved ? 'border border-[#3E7A4E] bg-[#EDF5EE] text-[#3E7A4E]' : 'bg-accent text-white'
            }`}
          >
            <Download size={14} />
            {saved ? t('已保存到相册手账', 'Saved & archived') : t('保存高清明信片', 'Save Postcard PNG')}
          </button>
        </div>
        <p className="mt-2 text-center font-mono text-[10px] tracking-[0.16em] text-muted">
          {t('明信片保存在此浏览器的手账中。', 'Postcards are archived in this browser.')}
        </p>
      </div>
    </div>
  )
}

function atmosphereFor(vibe: VibeId): Record<AtmosId, boolean> {
  const layers = VIBE_ATMOS[vibe]
  return { mist: layers.includes('mist'), golden: layers.includes('golden'), rain: layers.includes('rain') }
}
