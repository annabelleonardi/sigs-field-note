import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, CloudFog, Download, MapPin, Pause, Play, Sparkles, Sunrise } from 'lucide-react'
import LivingPostcardCanvas from './LivingPostcardCanvas'
import { engine, scaleNotesByName, VIBE_ATMOS, type AtmosId, type ColorMusic } from '../utils/synesthesia'
import { renderPostcard, downloadPostcard } from '../utils/postcard'
import { majorById, vibeById, zoneById, type EchoPin, type MemoryCard } from '../data/echoes'

interface KeepsakeProps {
  card: MemoryCard
  img: HTMLImageElement | null
  lang: 'zh' | 'en'
  onClose: () => void
  onPinToMap: (pin: EchoPin, card: MemoryCard) => void
  onSaveArchive: (card: MemoryCard) => void
}

export default function LivingKeepsake({ card, img, lang, onClose, onPinToMap, onSaveArchive }: KeepsakeProps) {
  const [playing, setPlaying] = useState(true)
  const [atmos, setAtmos] = useState(() => {
    const layers = VIBE_ATMOS[card.vibe]
    return { mist: layers.includes('mist'), golden: layers.includes('golden'), rain: layers.includes('rain') }
  })
  const audioSession = useRef<{ playing: boolean; atmos: Record<AtmosId, boolean> } | null>(null)
  const [note, setNote] = useState(card.note)
  const [hometown, setHometown] = useState(card.hometown)
  const [saved, setSaved] = useState(false)
  const [pinned, setPinned] = useState(false)
  // first-run coach mark: shown once, dismissed on first canvas touch, <3s attention
  const [coach, setCoach] = useState<'shown' | 'fading' | 'off'>(() => {
    try {
      return localStorage.getItem('sigs_fieldnote_coached_v1') ? 'off' : 'shown'
    } catch {
      return 'off'
    }
  })

  const dismissCoach = () => {
    if (coach === 'off') return
    try {
      localStorage.setItem('sigs_fieldnote_coached_v1', '1')
    } catch {
      /* storage unavailable — mark only persists for this session */
    }
    setCoach('fading')
    window.setTimeout(() => setCoach('off'), 500)
  }

  // auto-fade so the hint never holds attention longer than ~3s
  useEffect(() => {
    if (coach !== 'shown') return
    const t = window.setTimeout(() => dismissCoach(), 2400)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coach])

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

  useEffect(() => {
    const session = { playing: true, atmos }
    const ids = ['mist', 'golden', 'rain'] as const
    let confirmation: number | undefined
    audioSession.current = session
    void engine.unlock().then(() => {
      if (audioSession.current !== session) return
      engine.configure(music, card.major)
      if (session.playing) engine.startAmbient()
      engine.playChime(0, 0.7)
      confirmation = window.setTimeout(() => engine.playChime(2, 0.5), 180)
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
  }, [])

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
      hometown: hometown.trim() || (lang === 'zh' ? '未填家乡' : 'Somewhere on Earth'),
      major: c.major,
      zone: c.zone,
      note: c.note || (lang === 'zh' ? '（这条频率还没有留言）' : '(this frequency is still blank)'),
      culturalCN: `${zone.cn}·${major.cn}：${vibe.cn}的${card.scaleName}频率，在这里留下了一段${Math.round(c.ambient * 100)}% 环境能量的声景。`,
      culturalEN: `${zone.en} · ${major.en}: a ${vibe.en} moment at ${card.scaleName}, ${Math.round(c.ambient * 100)}% ambient energy folded into the soundscape.`,
      palette: c.palette,
      scaleName: c.scaleName,
      bpm: c.bpm,
      thumb: c.thumb,
      createdAt: c.createdAt,
      user: true,
    }
    setPinned(true)
    onPinToMap(pin, c)
  }

  const pluck = (degree: number, velocity: number) => {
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
    <div className="fade-in flex h-full flex-col bg-ink">
      {/* full-bleed living canvas */}
      <div className="relative min-h-0 flex-1" onPointerDownCapture={dismissCoach}>
        <LivingPostcardCanvas img={img} major={card.major} music={music} colors={card.palette} atmos={atmos} onPluck={pluck} />
        {coach !== 'off' && (
          <div
            className={`pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 transition-opacity duration-500 ${
              coach === 'fading' ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <span className="relative flex h-14 w-14 items-center justify-center">
              <span className="ripple-ring absolute inset-0 rounded-full border-2 border-white/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/90" />
            </span>
            <span className="rounded-full bg-black/25 px-4 py-2 font-serif text-[13px] tracking-wide text-white/90 backdrop-blur-sm">
              {lang === 'zh' ? '拖动指尖 · 聆听色彩' : 'Drag anywhere · hear the colors'}
            </span>
          </div>
        )}
        <button
          onClick={onClose}
          className="tactile absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1.5 text-[11px] text-white backdrop-blur-sm"
        >
          <ArrowLeft size={13} />
          {t('返回炼金室', 'Studio')}
        </button>
        <div className="absolute right-3 top-3 rounded-full bg-black/35 px-3 py-1.5 font-mono text-[10px] tabular-nums text-white backdrop-blur-sm">
          {card.scaleName} · {card.bpm} BPM
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 font-mono text-[11px] tracking-[0.18em] text-white/70">
          {t(major.physicsCN, major.physicsEN).toUpperCase()} · DRAG TO PLAY
        </div>
      </div>

      {/* control sheet */}
      <div className="scroll-thin max-h-[46%] overflow-y-auto rounded-t-3xl border-t border-cardline bg-paper px-5 pb-5 pt-4">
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
                {card.scaleName} · {card.bpm} BPM
              </div>
              <div className="text-[11px] text-muted">
                {t('暖度', 'Warmth')} {Math.round(card.warmth * 100)}% · {t(zone.cn, zone.en)} · {t(vibe.cn, vibe.en)}
              </div>
            </div>
          </div>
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
            placeholder={t('你的家乡 · Hometown (e.g. Jakarta → Shenzhen)', 'Hometown (e.g. Jakarta → Shenzhen)')}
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
          1080×1440 PNG · SAME-ORIGIN COMPOSITOR · SIGS FIELD-NOTE v1
        </p>
      </div>
    </div>
  )
}
