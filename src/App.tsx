import { useEffect, useRef, useState } from 'react'
import { Aperture, Languages, NotebookText, X } from 'lucide-react'
import CaptureTab, { type CaptureDraftInput } from './components/CaptureTab'
import LivingKeepsake from './components/LivingKeepsake'
import type { Study } from './components/PalaceStudies'
import MemoryPalace from './components/MemoryPalace'
import { loadMemoryPhoto, readSharedMemory } from './utils/memory'
import { engine, analyzePhoto } from './utils/synesthesia'
import { loadProfile } from './utils/profile'
import { makeThumb } from './utils/postcard'
import { loadArchive, saveArchive, type EchoPin, type MajorId, type MemoryCard, type VibeId, type ZoneId } from './data/echoes'

type Tab = 'capture' | 'palace'

interface Keepsake {
  card: MemoryCard
  img: HTMLImageElement | null
  origin: Tab
}

export default function App() {
  const [lang, setLang] = useState<'zh' | 'en'>(() => {
    try {
      return localStorage.getItem('sigs_fieldnote_lang_v1') === 'en' ? 'en' : 'zh'
    } catch {
      return 'zh'
    }
  })
  const [major, setMajor] = useState<MajorId>(() => loadProfile().major ?? 'ai')
  const [vibe, setVibe] = useState<VibeId>(() => loadProfile().vibe ?? 'focus')
  const [studyMode] = useState(() => new URLSearchParams(location.search).has('studies'))
  const [shared, setShared] = useState(readSharedMemory)
  const [tab, setTab] = useState<Tab>(studyMode || shared ? 'palace' : 'capture')
  const [zone, setZone] = useState<ZoneId | null>(null)
  const [notice, setNotice] = useState<'photo' | 'storage' | null>(null)
  const [opening, setOpening] = useState(false)
  const [showSoundHint, setShowSoundHint] = useState(false)
  const [showIosMuteHint, setShowIosMuteHint] = useState(false)
  const openRequest = useRef(0)
  const palaceScroll = useRef(0)
  const studyPreference = useRef<{ study: Study; examples: boolean }>({ study: 'diorama', examples: studyMode })
  const savedPulse = useRef(0)
  const [highlightZone, setHighlightZone] = useState<ZoneId | null>(null)
  const [cards, setCards] = useState<MemoryCard[]>([])
  const [userPins, setUserPins] = useState<EchoPin[]>([])
  const [keepsake, setKeepsake] = useState<Keepsake | null>(null)

  // hydrate archive from localStorage
  useEffect(() => {
    const store = loadArchive()
    setCards(store.cards)
    setUserPins(store.pins)
  }, [])

  useEffect(() => {
    const readLink = () => {
      const memory = readSharedMemory()
      setShared(memory)
      if (!memory) return
      openRequest.current++
      engine.stopJourney()
      setOpening(false)
      setNotice(null)
      setKeepsake(null)
      setTab('palace')
    }
    window.addEventListener('hashchange', readLink)
    return () => window.removeEventListener('hashchange', readLink)
  }, [])

  // Retry on touchend so Safari can unlock audio when the tap finishes.
  useEffect(() => {
    let firstTapCheck: number | undefined
    const unlock = () => {
      void engine.unlock().catch(() => {})
      if (firstTapCheck === undefined) {
        firstTapCheck = window.setTimeout(() => setShowSoundHint(!engine.isLive()), 250)
      }
    }
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('touchend', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('touchend', unlock)
      window.clearTimeout(firstTapCheck)
    }
  }, [])

  // iOS mutes Web Audio via the hardware silent switch even when the context
  // runs fine — show a one-time, dismissible unmute hint on iPhones.
  useEffect(() => {
    if (!/iPhone|iPod/i.test(navigator.userAgent)) return
    const timer = window.setTimeout(() => setShowIosMuteHint(true), 4000)
    const autoHide = window.setTimeout(() => setShowIosMuteHint(false), 12000)
    return () => {
      window.clearTimeout(timer)
      window.clearTimeout(autoHide)
    }
  }, [])

  useEffect(() => {
    if (!showSoundHint) return
    const timer = window.setInterval(() => {
      if (engine.isLive()) setShowSoundHint(false)
    }, 100)
    return () => window.clearInterval(timer)
  }, [showSoundHint])

  const alchemize = (draft: CaptureDraftInput) => {
    const music = analyzePhoto(draft.img)
    const thumb = makeThumb(draft.img)
    const card: MemoryCard = {
      id: crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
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
    setKeepsake({ card, img: draft.img, origin: 'capture' })
  }

  const changePerspective = (nextMajor: MajorId, nextVibe: VibeId) => {
    if (keepsake?.origin === 'capture') {
      setMajor(nextMajor)
      setVibe(nextVibe)
    }
    setKeepsake((current) => current && {
      ...current, card: { ...current.card, major: nextMajor, vibe: nextVibe },
    })
  }

  useEffect(() => () => window.clearTimeout(savedPulse.current), [])

  const saveMemory = (card: MemoryCard) => {
    const next = [card, ...cards.filter((item) => item.id !== card.id)]
    const result = saveArchive(next, userPins)
    if (result !== 'failed') {
      setCards(result === 'thumbnails' ? next.map((entry) => ({ ...entry, photoSrc: entry.thumb })) : next)
      setZone(card.zone)
      setHighlightZone(card.zone)
      window.clearTimeout(savedPulse.current)
      savedPulse.current = window.setTimeout(() => setHighlightZone(null), 7000)
    }
    return result
  }

  const deleteMemory = (cardId: string) => {
    const next = cards.filter((card) => card.id !== cardId)
    const pins = userPins.filter((pin) => pin.id !== cardId && pin.id !== `user-${cardId}`)
    const result = saveArchive(next, pins)
    setNotice(result === 'failed' ? 'storage' : null)
    if (result !== 'failed') {
      setCards(next)
      setUserPins(pins)
    }
  }

  const openMemory = async (card: MemoryCard) => {
    const request = ++openRequest.current
    void engine.unlock()
    engine.cancelChord()
    engine.stopJourney()
    setNotice(null)
    setOpening(true)
    const img = await loadMemoryPhoto(card)
    if (request !== openRequest.current) return
    setOpening(false)
    if (!img && !card.legacyPreview) {
      setNotice('photo')
      return
    }
    setKeepsake({ card, img, origin: 'palace' })
  }

  const goTo = (next: Tab) => {
    openRequest.current++
    setOpening(false)
    setNotice(null)
    engine.cancelChord()
    engine.stopJourney()
    setKeepsake(null)
    setTab(next)
  }

  const tabs = [
    { id: 'capture' as const, cn: '捕捉', en: 'Capture', icon: Aperture },
    { id: 'palace' as const, cn: '记忆宫殿', en: 'Memory Palace', icon: NotebookText },
  ]

  const navigation = (desktop: boolean) => (
    <nav aria-label={lang === 'zh' ? '主导航' : 'Main navigation'} className={desktop
      ? 'hidden items-center gap-7 lg:flex'
      : 'flex shrink-0 border-t border-cardline bg-paper pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5 lg:hidden'}>
      {tabs.map(({ id, cn, en, icon: Icon }) => (
        <button key={id} aria-current={tab === id && !keepsake ? 'page' : undefined} onClick={() => goTo(id)} className={`tactile flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[11px] lg:flex-row lg:gap-2 lg:whitespace-nowrap lg:border-b-2 lg:px-1 lg:py-3 lg:text-sm ${tab === id && !keepsake ? 'border-heritage font-semibold text-heritage' : 'border-transparent text-muted'}`}>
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
            key={keepsake.card.id}
            card={keepsake.card}
            img={keepsake.img}
            lang={lang}
            returnToPalace={keepsake.origin === 'palace'}
            onClose={() => goTo(keepsake.origin)}
            onViewPalace={() => goTo('palace')}
            onSaveMemory={saveMemory}
            onPerspectiveChange={changePerspective}
          />
        ) : tab === 'palace' ? (
          <MemoryPalace
            lang={lang} cards={cards} pins={userPins} selectedZone={zone} onSelectZone={setZone}
            highlightZone={highlightZone} scroll={palaceScroll} studyPreference={studyPreference} onCapture={() => goTo('capture')}
            onOpen={openMemory} onDelete={deleteMemory} studyMode={studyMode} shared={shared}
            opening={opening} notice={notice}
          />
        ) : null}
      </main>
      {!keepsake && navigation(false)}
      {showSoundHint && (
        <div className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-cardline bg-paper px-2 text-xs text-ink shadow-md">
          <button type="button" className="tactile px-2 py-2" onClick={() => void engine.unlock().catch(() => {})}>
            轻触开启声音 / Tap for sound
          </button>
          <button type="button" className="tactile p-2" aria-label={lang === 'zh' ? '关闭声音提示' : 'Dismiss sound hint'} onClick={() => setShowSoundHint(false)}>
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}
      {showIosMuteHint && (
        <div className="fixed bottom-20 left-1/2 z-50 flex max-w-[92vw] -translate-x-1/2 items-center gap-1 rounded-full border border-cardline bg-paper px-3 py-2 text-xs text-ink shadow-md">
          <span className="whitespace-normal">
            {lang === 'zh' ? '听不到声音？iPhone 静音开关会静音网页合成音，请关闭静音' : 'No sound? The iPhone silent switch mutes web audio — flip it off'}
          </span>
          <button type="button" className="tactile p-2" aria-label={lang === 'zh' ? '关闭提示' : 'Dismiss hint'} onClick={() => setShowIosMuteHint(false)}>
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
