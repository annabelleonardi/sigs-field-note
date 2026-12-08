import { useCallback, useEffect, useState } from 'react'
import { Aperture, Languages, Map, NotebookText } from 'lucide-react'
import CaptureTab, { type CaptureDraftInput } from './components/CaptureTab'
import LivingKeepsake from './components/LivingKeepsake'
import EchoMapTab from './components/EchoMapTab'
import ArchiveTab from './components/ArchiveTab'
import { engine, analyzePhoto } from './utils/synesthesia'
import { makeThumb } from './utils/postcard'
import { SEED_ECHOES, loadArchive, saveArchive, type EchoPin, type MajorId, type MemoryCard, type VibeId } from './data/echoes'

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
  const [major, setMajor] = useState<MajorId>('ai')
  const [vibe, setVibe] = useState<VibeId>('focus')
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
    const music = analyzePhoto(draft.img)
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
    setKeepsake({ card, img: draft.img })
  }

  const changePerspective = (nextMajor: MajorId, nextVibe: VibeId) => {
    setMajor(nextMajor)
    setVibe(nextVibe)
    setKeepsake((current) => current && {
      ...current, card: { ...current.card, major: nextMajor, vibe: nextVibe },
    })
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

  const navigation = (desktop: boolean) => (
    <nav aria-label={lang === 'zh' ? '主导航' : 'Main navigation'} className={desktop
      ? 'hidden items-center gap-7 lg:flex'
      : 'flex shrink-0 border-t border-cardline bg-paper pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5 lg:hidden'}>
      {tabs.map(({ id, cn, en, icon: Icon }) => (
        <button key={id} aria-current={tab === id && !keepsake ? 'page' : undefined} onClick={() => {
          if (tab !== id || keepsake) engine.cancelChord()
          setKeepsake(null)
          setTab(id)
        }} className={`tactile flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[11px] lg:flex-row lg:gap-2 lg:whitespace-nowrap lg:border-b-2 lg:px-1 lg:py-3 lg:text-sm ${tab === id && !keepsake ? 'border-heritage font-semibold text-heritage' : 'border-transparent text-muted'}`}>
          <Icon size={17} />
          {lang === 'zh' ? cn : en}
        </button>
      ))}
    </nav>
  )

  return (
    <div className="flex h-dvh flex-col bg-paper">
      <header className="shrink-0 border-b border-cardline">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-2 lg:px-10 lg:py-4">
          <div className="flex items-baseline gap-2 lg:gap-4">
            <span className="font-serif text-[22px] font-bold leading-none lg:text-[29px]">清深拾光</span>
            <span className="font-mono text-[9px] tracking-[.14em] text-heritage lg:text-[11px]">SIGS FIELD-NOTE</span>
          </div>
          {navigation(true)}
          <button
            onClick={() => setLang((current) => {
              const next = current === 'zh' ? 'en' : 'zh'
              try { localStorage.setItem('sigs_fieldnote_lang_v1', next) } catch { /* session language still applies */ }
              return next
            })}
            aria-label={lang === 'zh' ? '切换到英文' : 'Switch to Chinese'}
            className="tactile flex min-h-10 items-center gap-1 rounded-full border border-cardline bg-white px-3 font-mono text-[11px]"
          >
            <Languages size={13} className="text-muted" />
            <span className={lang === 'zh' ? 'font-bold text-ink' : 'text-muted'}>中</span>
            <span className="text-muted">/</span>
            <span className={lang === 'en' ? 'font-bold text-ink' : 'text-muted'}>EN</span>
          </button>
        </div>
      </header>

      <main className="relative mx-auto min-h-0 w-full max-w-[1440px] flex-1 overflow-hidden">
        <div className={tab === 'capture' && !keepsake ? 'relative h-full' : 'hidden'}>
          <CaptureTab lang={lang} major={major} vibe={vibe} setMajor={setMajor} setVibe={setVibe} visible={tab === 'capture' && !keepsake} onAlchemize={alchemize} />
        </div>
        {keepsake ? (
          <LivingKeepsake
            card={keepsake.card}
            img={keepsake.img}
            lang={lang}
            onClose={() => setKeepsake(null)}
            onPinToMap={pinToMap}
            onSaveArchive={saveToArchive}
            onPerspectiveChange={changePerspective}
          />
        ) : tab !== 'capture' ? (
          <div className="mx-auto h-full max-w-[920px]">
            {tab === 'map'
              ? <EchoMapTab lang={lang} pins={allPins} highlightId={highlightId} onDeletePin={deletePin} />
              : <ArchiveTab lang={lang} cards={cards} onDelete={deleteCard} />}
          </div>
        ) : null}
      </main>
      {!keepsake && navigation(false)}
    </div>
  )
}
