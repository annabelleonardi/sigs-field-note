import { useCallback, useEffect, useState } from 'react'
import { Aperture, Languages, Map, NotebookText } from 'lucide-react'
import CaptureTab, { type CaptureDraftInput } from './components/CaptureTab'
import LivingKeepsake from './components/LivingKeepsake'
import EchoMapTab from './components/EchoMapTab'
import ArchiveTab from './components/ArchiveTab'
import { engine, analyzePhoto } from './utils/synesthesia'
import { makeThumb } from './utils/postcard'
import { SEED_ECHOES, loadArchive, saveArchive, type EchoPin, type MemoryCard } from './data/echoes'

type Tab = 'capture' | 'map' | 'archive'

interface Keepsake {
  card: MemoryCard
  img: HTMLImageElement | null
}

export default function App() {
  const [lang, setLang] = useState<'zh' | 'en'>(() => {
    try {
      return localStorage.getItem('sigs_fieldnote_lang_v1') === 'en' ? 'en' : 'zh'
    } catch {
      return 'zh'
    }
  })
  const [tab, setTab] = useState<Tab>('capture')
  const [cards, setCards] = useState<MemoryCard[]>([])
  const [userPins, setUserPins] = useState<EchoPin[]>([])
  const [keepsake, setKeepsake] = useState<Keepsake | null>(null)
  const [highlightId, setHighlightId] = useState<string | null>(null)

  // hydrate archive from localStorage
  useEffect(() => {
    const store = loadArchive()
    setCards(store.cards)
    setUserPins(store.pins)
  }, [])

  // autoplay unlock on any first gesture
  useEffect(() => {
    const unlock = () => void engine.unlock()
    window.addEventListener('pointerdown', unlock, { once: true })
    return () => window.removeEventListener('pointerdown', unlock)
  }, [])

  const persist = useCallback((nextCards: MemoryCard[], nextPins: EchoPin[]) => {
    saveArchive(nextCards, nextPins)
    setCards(nextCards)
    setUserPins(nextPins)
  }, [])

  const alchemize = (draft: CaptureDraftInput) => {
    const music = analyzePhoto(draft.img, draft.major)
    const thumb = makeThumb(draft.img)
    const card: MemoryCard = {
      id: `${Date.now().toString(36)}`,
      createdAt: Date.now(),
      zone: draft.zone,
      major: draft.major,
      vibe: draft.vibe,
      note: '',
      hometown: '',
      photoSrc: draft.photoSrc,
      thumb,
      palette: music.swatches,
      scaleName: music.scaleName,
      bpm: music.bpm,
      warmth: music.warmth,
      seed: Math.floor(Math.random() * 2147483646) + 1,
      ambient: draft.ambient ?? 0.42,
      ambientRecorded: draft.ambient !== null,
    }
    engine.configure(music, draft.major)
    setKeepsake({ card, img: draft.img })
  }

  // card travels with the pin so a single persist writes both —
  // calling saveToArchive separately would race this stale `cards` closure
  const pinToMap = (pin: EchoPin, card?: MemoryCard) => {
    const exists = userPins.some((p) => p.id === pin.id)
    const nextPins = exists ? userPins.map((p) => (p.id === pin.id ? pin : p)) : [...userPins, pin]
    const nextCards = card
      ? cards.some((c) => c.id === card.id)
        ? cards.map((c) => (c.id === card.id ? card : c))
        : [card, ...cards]
      : cards
    persist(nextCards, nextPins)
    setHighlightId(pin.id)
    setKeepsake(null)
    setTab('map')
    window.setTimeout(() => setHighlightId(null), 5000)
  }

  const saveToArchive = (card: MemoryCard) => {
    const next = cards.some((c) => c.id === card.id) ? cards.map((c) => (c.id === card.id ? card : c)) : [card, ...cards]
    persist(next, userPins)
  }

  const deleteCard = (cardId: string) => {
    persist(
      cards.filter((c) => c.id !== cardId),
      userPins.filter((p) => p.id !== `user-${cardId}`),
    )
  }

  const deletePin = (pinId: string) => {
    const nextPins = userPins.filter((p) => p.id !== pinId)
    // the echo's sibling postcard shares the id without the `user-` prefix
    const cardId = pinId.replace(/^user-/, '')
    persist(
      cards.filter((c) => c.id !== cardId),
      nextPins,
    )
  }

  const allPins = [...SEED_ECHOES, ...userPins]

  const tabs: { id: Tab; cn: string; en: string; icon: typeof Aperture }[] = [
    { id: 'capture', cn: '捕捉', en: 'Capture', icon: Aperture },
    { id: 'map', cn: '漫游', en: 'Echo Map', icon: Map },
    { id: 'archive', cn: '手账', en: 'My Archive', icon: NotebookText },
  ]

  return (
    <div className="min-h-dvh w-full bg-desk sm:flex sm:h-dvh sm:items-center sm:justify-center sm:gap-8 sm:overflow-hidden">
      {/* desktop editorial caption card */}
      <aside className="hidden w-56 shrink-0 lg:block">
        <div className="rounded-2xl border border-[#DCD7CD] bg-[#FAF8F4] p-5">
          <div className="font-serif text-[18px] font-bold leading-snug">
            清深拾光
            <span className="mt-0.5 block font-mono text-[11px] font-medium tracking-[0.2em] text-[#E05A2B]">SIGS FIELD-NOTE</span>
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-[#6E6A61]">
            移动优先体验 · 桌面以手机框模拟。
          </p>
          <div className="mt-3 space-y-1.5 font-mono text-[12px] leading-relaxed text-[#6E6A61]">
            <p>01 — 拍摄或点选预设校园场景</p>
            <p>02 — 选择专业与心境，一键炼成声景</p>
            <p>03 — 在明信片上拖动手指，聆听色彩</p>
            <p>04 — 投递声景地图 / 保存 1080×1440 PNG</p>
          </div>
          <div className="mt-4 border-t border-[#E5E0D6] pt-3 font-mono text-[11px] leading-relaxed tracking-wide text-[#A8A397]">
            TSINGHUA SIGS<br />
            CAMPUS SOUND & SCENE<br />
            ALCHEMIST · 2026
          </div>
        </div>
      </aside>

      {/* phone frame */}
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-paper sm:h-[88dvh] sm:w-[440px] sm:shrink-0 sm:rounded-[32px] sm:border sm:border-[#DCD7CD] sm:shadow-2xl">
        {/* screen */}
        <div className="relative flex min-h-0 flex-1 flex-col">
          {/* top bar — language toggle only */}
          <div className="flex shrink-0 items-center justify-end border-b border-cardline bg-white/70 px-5 py-2">
            <button
              onClick={() =>
                setLang((l) => {
                  const next = l === 'zh' ? 'en' : 'zh'
                  try {
                    localStorage.setItem('sigs_fieldnote_lang_v1', next)
                  } catch {
                    /* storage unavailable — language stays session-only */
                  }
                  return next
                })
              }
              style={{ minHeight: 40 }}
              className="tactile flex items-center gap-1 rounded-full border border-cardline bg-white px-3 py-2 font-mono text-[11px]"
            >
              <Languages size={11} className="text-muted" />
              <span className={lang === 'zh' ? 'font-bold text-ink' : 'text-muted'}>中</span>
              <span className="text-cardline">/</span>
              <span className={lang === 'en' ? 'font-bold text-ink' : 'text-muted'}>EN</span>
            </button>
          </div>

          <div className={tab === 'capture' && !keepsake ? 'relative min-h-0 flex-1 overflow-hidden' : 'hidden'}>
            <CaptureTab lang={lang} visible={tab === 'capture' && !keepsake} onAlchemize={alchemize} />
          </div>
          {keepsake ? (
            <div className="absolute inset-x-0 bottom-0 top-0 z-50">
              <LivingKeepsake
                card={keepsake.card}
                img={keepsake.img}
                lang={lang}
                onClose={() => setKeepsake(null)}
                onPinToMap={pinToMap}
                onSaveArchive={saveToArchive}
              />
            </div>
          ) : tab !== 'capture' ? (
            <div className="relative min-h-0 flex-1 overflow-hidden">
              {tab === 'map' ? (
                <EchoMapTab lang={lang} pins={allPins} highlightId={highlightId} onDeletePin={deletePin} />
              ) : (
                <ArchiveTab lang={lang} cards={cards} onDelete={deleteCard} />
              )}
            </div>
          ) : null}
        </div>

        {/* tab bar */}
        {!keepsake && (
          <nav className="flex shrink-0 border-t border-cardline bg-white pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5">
            {tabs.map((tb) => {
              const active = tab === tb.id
              const Icon = tb.icon
              return (
                <button
                  key={tb.id}
                  onClick={() => {
                    if (tab !== tb.id) engine.cancelChord()
                    setTab(tb.id)
                  }}
                  className={`tactile flex flex-1 flex-col items-center gap-0.5 py-1.5 ${active ? 'text-ink' : 'text-muted'}`}
                >
                  <Icon size={19} strokeWidth={active ? 2.4 : 1.8} />
                  <span className={`text-[11px] ${active ? 'font-bold' : ''}`}>{lang === 'zh' ? tb.cn : tb.en}</span>
                </button>
              )
            })}
          </nav>
        )}
      </div>
    </div>
  )
}
