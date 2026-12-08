# 清深拾光 · SIGS Field-Note — Full Source Audit Pack v3 (current as of commit 476eabb, 2026-12-08 23:15)

You are a hypercritical judge for the 2026 Tsinghua SIGS Interactive Creative Design Competition. Evaluate against a 95+/100 First-Prize bar (40+ competing submissions). No praise for basic scaffolding.

Context: v3. Architecture as of this commit: two tabs (Capture + Memory Palace), desktop native editorial exhibition / mobile journal (no phone-frame), CampusDiorama grounded in the official SIGS campus plan, journey composer (harmony/motif/cadence), real bundled instrument samples, shareable memory URLs, quota-safe full-res archive persistence, illustrative memories for first-run. Previously fixed (verify, do not re-report): delay/reverb bus wiring, postcard footer collision, pin/archive stale-closure race, atmosphere leak, object-URL leak, positional pluck mapping, blob-only thumb substitution.

Audit these 6 points with exact file/line citations:
1. Visual taste: Poetic Camera / Muji / TE Field on warm archival paper #FAF8F4 — black voids, overflow, AI-gradient slop, desktop/mobile layout quality.
2. 5-second desktop judge test: preset → warm sound → drag physics/chimes → journey playback → PNG export, no dead ends without camera/mic.
3. Web Audio DSP quality (src/utils/synesthesia.ts incl. playJourney): lowpass <=1600Hz, delay bus wired, compressor -18dB/4, envelope rules (sample exception documented in rules), autoplay unlock, sample-load fallback.
4. Major-specific differentiation: physics AND sampled timbre per major, plus journey voice assignment by major.
5. Same-origin PNG export, persistence quota-safety, share-URL validation (src/utils/memory.ts).
6. SIGS campus authenticity: diorama vs official plan, presets, hometown x major stories.

Output: (1) Score XX/100 + prize tier, (2) ranked flaws with citations, (3) surgical fix list.

---

## FILE: package.json
```
{
  "name": "university-town-frequency",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "lucide-react": "^0.469.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.0.0",
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.4",
    "tailwindcss": "^4.0.0",
    "typescript": "~5.6.2",
    "vite": "^6.0.3"
  }
}
```

## FILE: index.html
```
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#EDEAE2" />
    <title>清深拾光 · SIGS Field-Note</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Noto+Sans+SC:wght@400;500;700&family=Noto+Serif+SC:wght@500;600;700;900&display=swap"
      rel="stylesheet"
    />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

## FILE: src/index.css
```
@import "tailwindcss";

@theme {
  --font-sans: "Inter", "Noto Sans SC", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
  --font-serif: "Noto Serif SC", Georgia, serif;

  --color-paper: #faf8f4;
  --color-card: #ffffff;
  --color-cardline: #e5e0d6;
  --color-ink: #1c1b18;
  --color-muted: #6e6a61;
  --color-accent: #e05a2b;
  --color-heritage: #660874;
  --color-desk: #e3dfd6;
}

html,
body,
#root {
  height: 100%;
}

body {
  background: var(--color-desk);
  font-family: var(--font-sans);
  color: var(--color-ink);
  -webkit-font-smoothing: antialiased;
  overscroll-behavior: none;
}

/* ---- archival paper texture ---- */
.paper-grain {
  background-image: radial-gradient(circle, rgba(28, 27, 24, 0.022) 1px, transparent 1px);
  background-size: 5px 5px;
}

/* ---- tactile buttons ---- */
.tactile {
  transition:
    transform 0.08s ease,
    box-shadow 0.08s ease,
    background 0.15s ease;
}
.tactile:active {
  transform: translateY(1px) scale(0.99);
}

.card-shadow {
  box-shadow: 0 1px 2px rgba(28, 27, 24, 0.05), 0 8px 24px -12px rgba(28, 27, 24, 0.14);
}

/* ---- scrollbars inside the phone frame ---- */
.scroll-thin {
  scrollbar-width: thin;
  scrollbar-color: #d9d3c7 transparent;
}
.scroll-thin::-webkit-scrollbar {
  width: 3px;
}
.scroll-thin::-webkit-scrollbar-thumb {
  background: #d9d3c7;
  border-radius: 2px;
}

/* ---- pin pulse on the echo map ---- */
@keyframes pin-pulse {
  0% {
    transform: scale(1);
    opacity: 0.55;
  }
  70% {
    transform: scale(2.1);
    opacity: 0;
  }
  100% {
    transform: scale(2.1);
    opacity: 0;
  }
}
.pin-pulse {
  transform-box: fill-box;
  transform-origin: center;
  animation: pin-pulse 2.4s ease-out infinite;
}

/* one-shot variant: a single breath, used by the map's idle life */
@keyframes pin-pulse-once {
  0% {
    transform: scale(1);
    opacity: 0.5;
  }
  70% {
    transform: scale(2.1);
    opacity: 0;
  }
  100% {
    transform: scale(2.1);
    opacity: 0;
  }
}
.pin-pulse-once {
  transform-box: fill-box;
  transform-origin: center;
  animation: pin-pulse-once 1.7s ease-out 1 forwards;
}

/* coach-mark ripple ring on the living canvas */
@keyframes ripple-ring {
  0% {
    transform: scale(0.35);
    opacity: 0.75;
  }
  100% {
    transform: scale(1.9);
    opacity: 0;
  }
}
.ripple-ring {
  animation: ripple-ring 2.4s ease-out infinite;
}

/* alchemize ceremony: palette dots merge, ring pulses, then crossfade */
@keyframes ceremony-merge {
  0% {
    transform: translate(var(--dx, 0), var(--dy, 0));
    opacity: 0.4;
  }
  55% {
    transform: translate(0, 0);
    opacity: 1;
  }
  100% {
    transform: translate(0, 0);
    opacity: 0.15;
  }
}
.ceremony-dot {
  position: absolute;
  animation: ceremony-merge 0.7s ease-in forwards;
}
@keyframes ceremony-pulse {
  0% {
    transform: scale(0.5);
    opacity: 0;
  }
  45% {
    opacity: 1;
  }
  100% {
    transform: scale(1.7);
    opacity: 0.9;
  }
}
.ceremony-pulse {
  animation: ceremony-pulse 0.7s ease-out forwards;
}
@keyframes ceremony-fade {
  0%,
  40% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}
.ceremony-fade {
  animation: ceremony-fade 0.7s ease forwards;
}
@keyframes ceremony-out {
  to {
    opacity: 0;
  }
}
.ceremony-overlay {
  animation: ceremony-out 0.3s ease 0.7s forwards;
}

/* horizontal rails & carousel — hide the scrollbar, keep native momentum */
.no-scrollbar {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.no-scrollbar::-webkit-scrollbar {
  display: none;
}

@keyframes bottom-sheet-up {
  from {
    transform: translateY(100%);
  }
  to {
    transform: translateY(0);
  }
}
.sheet-up {
  animation: bottom-sheet-up 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
.fade-in {
  animation: fade-in 0.25s ease;
}

@keyframes shimmer-line {
  0%,
  100% {
    opacity: 0.35;
  }
  50% {
    opacity: 1;
  }
}
.shimmer {
  animation: shimmer-line 1.8s ease-in-out infinite;
}
```

## FILE: src/App.tsx
```
import { useEffect, useRef, useState } from 'react'
import { Aperture, Languages, NotebookText } from 'lucide-react'
import CaptureTab, { type CaptureDraftInput } from './components/CaptureTab'
import LivingKeepsake from './components/LivingKeepsake'
import type { Study } from './components/PalaceStudies'
import MemoryPalace from './components/MemoryPalace'
import { loadMemoryPhoto, readSharedMemory } from './utils/memory'
import { engine, analyzePhoto } from './utils/synesthesia'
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
  const [major, setMajor] = useState<MajorId>('ai')
  const [vibe, setVibe] = useState<VibeId>('focus')
  const [studyMode] = useState(() => new URLSearchParams(location.search).has('studies'))
  const [shared, setShared] = useState(readSharedMemory)
  const [tab, setTab] = useState<Tab>(studyMode || shared ? 'palace' : 'capture')
  const [zone, setZone] = useState<ZoneId | null>(null)
  const [notice, setNotice] = useState<'photo' | 'storage' | null>(null)
  const [opening, setOpening] = useState(false)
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

  // autoplay unlock on any first gesture
  useEffect(() => {
    const unlock = () => void engine.unlock()
    window.addEventListener('pointerdown', unlock, { once: true })
    return () => window.removeEventListener('pointerdown', unlock)
  }, [])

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
    </div>
  )
}
```

## FILE: src/main.tsx
```
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

## FILE: src/utils/synesthesia.ts
```
import type { JourneyPlan } from './journey'
/**
 * synesthesia.ts — Studio-grade Web Audio DSP + photo→music mapping.
 *
 * DSP guarantees (per project rules):
 *  · Every voice passes a warm low-pass BiquadFilterNode (600–1600 Hz, Q 0.7)
 *  · Stereo feedback delay/reverb bus
 *  · Master DynamicsCompressor (threshold -18 dB, ratio 4)
 *  · Envelopes: linearRamp attack >= 0.08 s, exponentialRamp release >= 0.6 s
 *  · Autoplay unlock on first user gesture
 */

import { arrangementTempo, type MajorId, type VibeId } from '../data/echoes'

/* ------------------------------------------------------------ color → music */

export interface ColorMusic {
  swatches: string[]
  scaleName: string
  scaleNotes: number[] // MIDI numbers
  bpm: number
  warmth: number // 0..1
  brightness: number // 0..1
}

const SCALES: { name: string; notes: number[]; warmth: number }[] = [
  { name: 'Dmaj9', notes: [50, 52, 54, 57, 59, 62, 64, 66, 69], warmth: 0.85 },
  { name: 'G6', notes: [55, 57, 59, 62, 64, 67, 69, 71, 74], warmth: 0.62 },
  { name: 'Fmaj7', notes: [53, 55, 57, 60, 62, 65, 67, 69, 72], warmth: 0.5 },
  { name: 'Cmaj9', notes: [48, 50, 52, 55, 59, 60, 62, 64, 67], warmth: 0.34 },
  { name: 'Amin11', notes: [45, 47, 50, 52, 55, 57, 60, 62, 64], warmth: 0.2 },
  { name: 'Pelog', notes: [48, 49, 52, 54, 56, 60, 61, 64, 66], warmth: 0.55 },
]

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

/** Recover scale note frequencies from a stored scale name. */
export function scaleNotesByName(name: string): number[] {
  return (SCALES.find((s) => s.name === name) ?? SCALES[0]).notes
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
  else if (max === g) h = ((b - r) / d + 2) / 6
  else h = ((r - g) / d + 4) / 6
  return [h, s, l]
}

const hslToHex = (h: number, s: number, l: number): string => {
  const f = (n: number) => {
    const k = (n + h * 12) % 12
    const a = s * Math.min(l, 1 - l)
    const v = l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)))
    return Math.round(255 * v)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

/** Sample real pixel hue / luminance / saturation and derive swatches + scale. */
export function analyzePhoto(img: HTMLImageElement): ColorMusic {
  const S = 52
  const canvas = document.createElement('canvas')
  canvas.width = S
  canvas.height = S
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const scale = Math.max(S / img.width, S / img.height)
  ctx.drawImage(img, (S - img.width * scale) / 2, (S - img.height * scale) / 2, img.width * scale, img.height * scale)
  const data = ctx.getImageData(0, 0, S, S).data

  const hueBuckets = new Array(12).fill(0).map(() => ({ count: 0, r: 0, g: 0, b: 0, sat: 0 }))
  let warm = 0
  let lumSum = 0
  let lumSqSum = 0
  let satSum = 0
  const total = S * S

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const [h, s, l] = rgbToHsl(r, g, b)
    lumSum += l
    lumSqSum += l * l
    satSum += s
    if (h < 70 / 360 || h > 320 / 360) warm += s // warm hue weighted by saturation
    const bucket = Math.floor(h * 12) % 12
    const wgt = 0.25 + s
    const bk = hueBuckets[bucket]
    bk.count += wgt
    bk.r += r * wgt
    bk.g += g * wgt
    bk.b += b * wgt
    bk.sat += s
  }

  const brightness = lumSum / total
  const contrast = Math.sqrt(Math.max(0, lumSqSum / total - brightness * brightness))
  const avgSat = satSum / total
  const warmth = warm / total

  // top 3 distinct hue buckets -> display swatches with editorial boost
  const ranked = hueBuckets
    .map((bk, i) => ({ i, ...bk }))
    .filter((bk) => bk.count > 1)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
  const swatches = ranked.map((bk) => {
    const h = bk.i / 12 + 1 / 24
    const s = Math.min(0.75, Math.max(0.3, bk.sat / (bk.count + 0.001) * 1.15))
    const l = Math.min(0.64, Math.max(0.42, brightness * 1.15))
    return hslToHex(h, s, l)
  })
  while (swatches.length < 3) {
    swatches.push(brightness > 0.5 ? '#E8B84B' : brightness > 0.3 ? '#8FA6B8' : '#2A3852')
  }

  // Photo warmth drives modality for new keepsakes. Legacy scales remain playable.
  let chosen: (typeof SCALES)[number]
  if (warmth > 0.42) chosen = SCALES[0]
  else if (warmth > 0.26) chosen = SCALES[1]
  else if (warmth > 0.16) chosen = SCALES[2]
  else if (warmth > 0.09) chosen = SCALES[3]
  else chosen = SCALES[4]

  const bpm = Math.round(Math.min(92, Math.max(60, 60 + brightness * 26 + contrast * 40 + avgSat * 10)))

  return { swatches, scaleName: chosen.name, scaleNotes: chosen.notes, bpm, warmth: Math.round(warmth * 100) / 100, brightness }
}

/* -------------------------------------------------------------- the engine */

export type Timbre = MajorId
export type AtmosId = 'mist' | 'golden' | 'rain'

/** Vibe chosen in the studio -> atmosphere layers the keepsake opens with */
export const VIBE_ATMOS: Record<VibeId, AtmosId[]> = {
  focus: ['mist'],
  chill: ['golden'],
  spark: ['golden', 'mist'],
  homesick: ['rain'],
}

/* ------------------------------------------------- sampled instruments */

type InstrumentId = 'marimba' | 'celesta' | 'vibraphone' | 'piano' | 'guitar-nylon'

interface SampleDef {
  midi: number
  url: string
}

/** One-shot instrument samples (GeneralUser GS via midi-js-soundfonts —
 * MIT repo, free license). Bundled locally under /public/samples, fetched
 * and decoded once per session, lazily on unlock. */
const SAMPLE_SETS: Record<InstrumentId, SampleDef[]> = {
  marimba: [
    { midi: 48, url: '/samples/marimba/C3.mp3' },
    { midi: 53, url: '/samples/marimba/F3.mp3' },
    { midi: 57, url: '/samples/marimba/A3.mp3' },
    { midi: 60, url: '/samples/marimba/C4.mp3' },
    { midi: 64, url: '/samples/marimba/E4.mp3' },
    { midi: 67, url: '/samples/marimba/G4.mp3' },
  ],
  celesta: [
    { midi: 60, url: '/samples/celesta/C4.mp3' },
    { midi: 64, url: '/samples/celesta/E4.mp3' },
    { midi: 67, url: '/samples/celesta/G4.mp3' },
    { midi: 72, url: '/samples/celesta/C5.mp3' },
    { midi: 76, url: '/samples/celesta/E5.mp3' },
    { midi: 79, url: '/samples/celesta/G5.mp3' },
  ],
  vibraphone: [
    { midi: 48, url: '/samples/vibraphone/C3.mp3' },
    { midi: 53, url: '/samples/vibraphone/F3.mp3' },
    { midi: 57, url: '/samples/vibraphone/A3.mp3' },
    { midi: 60, url: '/samples/vibraphone/C4.mp3' },
    { midi: 64, url: '/samples/vibraphone/E4.mp3' },
    { midi: 67, url: '/samples/vibraphone/G4.mp3' },
  ],
  piano: [
    { midi: 48, url: '/samples/piano/C3.mp3' },
    { midi: 53, url: '/samples/piano/F3.mp3' },
    { midi: 57, url: '/samples/piano/A3.mp3' },
    { midi: 60, url: '/samples/piano/C4.mp3' },
    { midi: 64, url: '/samples/piano/E4.mp3' },
    { midi: 67, url: '/samples/piano/G4.mp3' },
  ],
  'guitar-nylon': [
    { midi: 45, url: '/samples/guitar-nylon/A2.mp3' },
    { midi: 48, url: '/samples/guitar-nylon/C3.mp3' },
    { midi: 52, url: '/samples/guitar-nylon/E3.mp3' },
    { midi: 55, url: '/samples/guitar-nylon/G3.mp3' },
    { midi: 57, url: '/samples/guitar-nylon/A3.mp3' },
    { midi: 60, url: '/samples/guitar-nylon/C4.mp3' },
  ],
}

/** Each major's sampled voice — oscillator voices stay as instant fallback. */
const TIMBRE_INSTRUMENT: Record<Timbre, InstrumentId> = {
  ai: 'celesta',
  marine: 'vibraphone',
  design: 'piano',
  materials: 'marimba',
  env: 'piano',
  bio: 'vibraphone',
  habitat: 'guitar-nylon',
  global: 'guitar-nylon',
  systems: 'marimba',
  management: 'piano',
  other: 'guitar-nylon',
}

/** Chord-tone voicings for each saved pitch palette. */
const PROGRESSIONS: Record<string, number[][]> = {
  Dmaj9: [[50, 54, 57], [55, 59, 62], [47, 50, 54]],
  G6: [[55, 59, 62], [48, 52, 55], [52, 55, 59]],
  Fmaj7: [[53, 57, 60], [58, 62, 65], [50, 53, 57]],
  Cmaj9: [[48, 52, 55], [53, 57, 60], [57, 60, 64]],
  Amin11: [[45, 48, 52], [41, 45, 48], [48, 52, 55]],
  Pelog: [[48, 52, 56], [49, 54, 56], [48, 52, 54]],
}

interface PerformanceProfile {
  beats: [number, number, number]
  tones: [number, number, number]
  register: number
  touch: number
}

const PERFORMANCE: Record<Timbre, PerformanceProfile> = {
  ai:         { beats: [0.5, 2, 2.5], tones: [2, 1, 0], register: 12, touch: 1 },
  design:     { beats: [0.75, 1.75, 3.25], tones: [0, 2, 1], register: 12, touch: 0.94 },
  systems:    { beats: [0.75, 1.5, 2.75], tones: [1, 2, 0], register: 12, touch: 1.08 },
  materials:  { beats: [1, 2.25, 2.75], tones: [0, 1, 0], register: 0, touch: 0.9 },
  marine:     { beats: [1.25, 2.5, 3.5], tones: [2, 0, 1], register: 12, touch: 0.9 },
  env:        { beats: [1.5, 2.5, 3.25], tones: [1, 0, 1], register: 0, touch: 0.83 },
  bio:        { beats: [0.5, 1, 3], tones: [1, 2, 1], register: 0, touch: 1.04 },
  habitat:    { beats: [0.5, 1.75, 3], tones: [2, 0, 2], register: 0, touch: 1 },
  management: { beats: [0.5, 1.5, 3.5], tones: [0, 1, 2], register: 0, touch: 0.96 },
  other:      { beats: [1.25, 2.25, 3.25], tones: [2, 1, 0], register: 0, touch: 0.92 },
  global:     { beats: [0.5, 2, 2.5], tones: [2, 1, 0], register: 0, touch: 1 },
}

const FALLBACK_TIMBRE: Partial<Record<Timbre, Timbre>> = { systems: 'materials', management: 'design', other: 'global' }
const MOOD: Record<VibeId, { gain: number; density: number }> = {
  focus: { gain: 1, density: 0.65 },
  chill: { gain: 0.85, density: 0.42 },
  spark: { gain: 1.06, density: 0.92 },
  homesick: { gain: 0.84, density: 0.32 },
}

interface Arrangement {
  seed: number
  vibe: VibeId
  energy?: number
}

class SynesthesiaEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private compressor: DynamicsCompressorNode | null = null
  private noiseBuf: AudioBuffer | null = null

  private chimeBus: GainNode | null = null
  private padBus: GainNode | null = null
  private atmosBus: GainNode | null = null
  private delaySend: GainNode | null = null

  private atmosGains: Partial<Record<AtmosId, GainNode[]>> = {}
  private atmosSources: Partial<Record<AtmosId, AudioScheduledSourceNode[]>> = {}
  private atmosTimers: Partial<Record<AtmosId, number>> = {}

  private notes: number[] = SCALES[0].notes
  private scaleName = SCALES[0].name
  private timbre: Timbre = 'ai'
  private arrangement: Arrangement = { seed: 1, vibe: 'focus' }
  private hasPerformanceProfile = false
  private bpm = 72
  private chordTimers: number[] = []
  private journey: { output?: GainNode; timer?: number; sources: AudioBufferSourceNode[] } | null = null
  private ambientTimer: number | null = null
  private ambientGain: GainNode | null = null
  private sampleBuffers: Partial<Record<InstrumentId, { midi: number; buf: AudioBuffer }[]>> = {}
  private sampleLoading: Partial<Record<InstrumentId, Promise<void>>> = {}

  /** Create/resume the AudioContext. Safe to call on every gesture. */
  async unlock(): Promise<void> {
    if (!this.ctx) this.buildGraph()
    if (this.ctx!.state === 'suspended') await this.ctx!.resume()
    this.preloadTimbre()
  }

  isLive(): boolean {
    return this.ctx !== null && this.ctx.state === 'running'
  }

  private buildGraph(): void {
    const ctx = new AudioContext()
    this.ctx = ctx

    // master: bus -> compressor -> out
    this.compressor = ctx.createDynamicsCompressor()
    this.compressor.threshold.value = -18
    this.compressor.ratio.value = 4
    this.compressor.knee.value = 20
    this.compressor.connect(ctx.destination)

    this.master = ctx.createGain()
    this.master.gain.value = 0.9
    this.master.connect(this.compressor)

    // shared warm voice low-pass
    const warm = ctx.createBiquadFilter()
    warm.type = 'lowpass'
    warm.frequency.value = 1400
    warm.Q.value = 0.7
    warm.connect(this.master)
    this.chimeBus = ctx.createGain()
    this.chimeBus.gain.value = 0.8
    this.chimeBus.connect(warm)

    // pad has its own warmer filter
    const padFilter = ctx.createBiquadFilter()
    padFilter.type = 'lowpass'
    padFilter.frequency.value = 950
    padFilter.Q.value = 0.7
    padFilter.connect(this.master)
    this.padBus = ctx.createGain()
    this.padBus.gain.value = 0.7
    this.padBus.connect(padFilter)

    this.atmosBus = ctx.createGain()
    this.atmosBus.gain.value = 1
    const atmosFilter = this.warmFilter(1600)
    this.atmosBus.connect(atmosFilter)
    atmosFilter.connect(this.master)

    // stereo feedback delay / reverb bus
    this.delaySend = ctx.createGain()
    this.delaySend.gain.value = 0.28
    const dl = ctx.createDelay(2)
    dl.delayTime.value = 0.42
    const dr = ctx.createDelay(2)
    dr.delayTime.value = 0.53
    const fbl = ctx.createGain()
    fbl.gain.value = 0.32
    const fbr = ctx.createGain()
    fbr.gain.value = 0.32
    const damp = ctx.createBiquadFilter()
    damp.type = 'lowpass'
    damp.frequency.value = 1800
    const pl = ctx.createStereoPanner()
    pl.pan.value = -0.6
    const pr = ctx.createStereoPanner()
    pr.pan.value = 0.6
    this.delaySend.connect(dl)
    this.delaySend.connect(dr)
    dl.connect(damp)
    dr.connect(damp)
    damp.connect(fbl)
    damp.connect(fbr)
    fbl.connect(dl)
    fbr.connect(dr)
    dl.connect(pl)
    dr.connect(pr)
    pl.connect(this.master)
    pr.connect(this.master)
    // Feed the stereo delay from the same filtered signals as the dry mix.
    warm.connect(this.delaySend)
    padFilter.connect(this.delaySend)
    atmosFilter.connect(this.delaySend)

    this.noiseBuf = this.makeNoise(3)
  }

  private makeNoise(seconds: number): AudioBuffer {
    const ctx = this.ctx!
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
    const d = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1
      last = last * 0.96 + white * 0.04
      d[i] = last * 2.4 + white * 0.3
    }
    return buf
  }

  configure(music: ColorMusic, timbre: Timbre, arrangement?: Arrangement): void {
    this.stopJourney()
    this.cancelChord()
    this.notes = music.scaleNotes
    this.scaleName = music.scaleName
    this.timbre = timbre
    this.hasPerformanceProfile = arrangement !== undefined
    this.arrangement = arrangement ?? { seed: 1, vibe: 'focus' }
    this.bpm = arrangementTempo(music.bpm, this.arrangement.vibe)
    this.preloadTimbre()
  }

  /* -------------------------------------------------- sample playback */

  /** Kick off lazy sample loading for the current timbre (no-op if loaded). */
  private preloadTimbre(): void {
    if (this.ctx) void this.loadInstrument(TIMBRE_INSTRUMENT[this.timbre])
  }

  /** Lazily fetch + decode an instrument's one-shot buffers (once per session). */
  private loadInstrument(id: InstrumentId): Promise<void> {
    if (this.sampleBuffers[id]) return Promise.resolve()
    const pending = this.sampleLoading[id]
    if (pending) return pending
    const p = Promise.all(
      SAMPLE_SETS[id].map(async (s) => {
        try {
          const res = await fetch(s.url)
          if (!res.ok) return null
          const ab = await res.arrayBuffer()
          const buf = await this.ctx!.decodeAudioData(ab)
          return { midi: s.midi, buf }
        } catch {
          return null
        }
      }),
    )
      .then((sets) => {
        const ok = sets.filter((s): s is { midi: number; buf: AudioBuffer } => s !== null)
        if (ok.length) this.sampleBuffers[id] = ok
      })
      .catch(() => {
        /* samples unavailable — oscillator fallback keeps playing */
      })
      .finally(() => {
        delete this.sampleLoading[id]
      })
    this.sampleLoading[id] = p
    return p
  }

  /** Pitch-shift the nearest sample to the target MIDI note; velocity-scaled. */
  private playSample(id: InstrumentId, midi: number, velocity: number, t: number, out = this.chimeBus!): AudioBufferSourceNode | undefined {
    const set = this.sampleBuffers[id]
    if (!set || !this.ctx) return
    const nearest = set.reduce((a, b) => (Math.abs(b.midi - midi) < Math.abs(a.midi - midi) ? b : a))
    const rate = Math.pow(2, (midi - nearest.midi) / 12)
    const dur = nearest.buf.duration / rate
    const src = this.ctx.createBufferSource()
    src.buffer = nearest.buf
    src.playbackRate.value = rate
    const g = this.ctx.createGain()
    // samples carry their own natural attack — only an anti-click fade-in
    // and a short tail release, so the pluck/strike stays crisp
    const peak = Math.min(0.85, velocity * 0.5)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(peak, t + 0.004)
    g.gain.setValueAtTime(peak, t + Math.max(0.02, dur - 0.3))
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(g)
    g.connect(out)
    src.start(t)
    src.stop(t + dur)
    return src
  }

  /* ---------------------------------------------------------------- voices */

  /** Envelope helper: linear attack >= 0.08 s, exponential release >= 0.6 s. */
  private env(node: GainNode, peak: number, attack: number, hold: number, release: number, t0: number): void {
    const atk = Math.max(0.08, attack)
    const rel = Math.max(0.6, release)
    node.gain.setValueAtTime(0.0001, t0)
    node.gain.linearRampToValueAtTime(peak, t0 + atk)
    node.gain.setValueAtTime(peak, t0 + atk + hold)
    node.gain.exponentialRampToValueAtTime(0.0001, t0 + atk + hold + rel)
  }

  private warmFilter(freq: number): BiquadFilterNode {
    const ctx = this.ctx!
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = Math.min(1600, Math.max(600, freq))
    f.Q.value = 0.7
    return f
  }

  /** Interactive touch chime — timbre switches with the selected major. */
  playChime(degree: number, velocity: number): void {
    if (!this.ctx || !this.chimeBus) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const profile = PERFORMANCE[this.timbre]
    const register = this.hasPerformanceProfile ? profile.register : 12
    const note = this.notes[((degree % this.notes.length) + this.notes.length) % this.notes.length] + register
    const f = midiToFreq(note)
    const vel = Math.min(1, Math.max(0.15, velocity * (this.hasPerformanceProfile ? profile.touch : 1)))
    const out = this.chimeBus

    // sampled instrument once buffers are ready (real-instrument sound);
    // the oscillator voices below remain the instant fallback while loading
    const inst = TIMBRE_INSTRUMENT[this.timbre]
    if (this.sampleBuffers[inst]) {
      // Keep high gestures near the instrument's sampled register.
      const ceiling = SAMPLE_SETS[inst][SAMPLE_SETS[inst].length - 1].midi + 4
      const octaves = Math.max(0, Math.ceil((note - ceiling) / 12))
      this.playSample(inst, note - 12 * octaves, vel, t)
      return
    }
    void this.loadInstrument(inst)

    const fallback = FALLBACK_TIMBRE[this.timbre] ?? this.timbre
    switch (fallback) {
      case 'ai': {
        // crystalline FM bell
        const carrier = ctx.createOscillator()
        carrier.type = 'sine'
        carrier.frequency.value = f
        const mod = ctx.createOscillator()
        mod.type = 'sine'
        mod.frequency.value = f * 2.98
        const modGain = ctx.createGain()
        modGain.gain.setValueAtTime(f * 2.2 * vel, t)
        modGain.gain.exponentialRampToValueAtTime(f * 0.15, t + 0.5)
        mod.connect(modGain)
        modGain.connect(carrier.frequency)
        const g = ctx.createGain()
        this.env(g, vel * 0.22, 0.08, 0.1, 1.3, t)
        carrier.connect(g)
        g.connect(out)
        carrier.start(t)
        mod.start(t)
        carrier.stop(t + 2.2)
        mod.stop(t + 2.2)
        break
      }
      case 'marine': {
        // droplet chime: pitch-drop sine
        const o = ctx.createOscillator()
        o.type = 'sine'
        o.frequency.setValueAtTime(f * 2.1, t)
        o.frequency.exponentialRampToValueAtTime(f, t + 0.14)
        const g = ctx.createGain()
        this.env(g, vel * 0.24, 0.08, 0.05, 0.8, t)
        o.connect(g)
        g.connect(out)
        o.start(t)
        o.stop(t + 1.6)
        break
      }
      case 'design': {
        // warm electric-piano dyad: triangle + sine chorus
        for (const det of [0, 0.4]) {
          const o = ctx.createOscillator()
          o.type = 'triangle'
          o.frequency.value = f
          o.detune.value = det * 8
          const s = ctx.createOscillator()
          s.type = 'sine'
          s.frequency.value = f
          s.detune.value = -det * 6
          const g = ctx.createGain()
          this.env(g, vel * 0.12, 0.08, 0.15, 1.0, t)
          const g2 = ctx.createGain()
          g2.gain.value = 0.6
          o.connect(g2)
          s.connect(g2)
          g2.connect(g)
          g.connect(out)
          o.start(t)
          s.start(t)
          o.stop(t + 1.6)
          s.stop(t + 1.6)
        }
        break
      }
      case 'materials': {
        // resonant marimba: fundamental + 4th partial
        const o = ctx.createOscillator()
        o.type = 'sine'
        o.frequency.value = f
        const g = ctx.createGain()
        this.env(g, vel * 0.26, 0.08, 0.06, 0.9, t)
        o.connect(g)
        g.connect(out)
        const o2 = ctx.createOscillator()
        o2.type = 'sine'
        o2.frequency.value = f * 4.02
        const g2 = ctx.createGain()
        this.env(g2, vel * 0.045, 0.08, 0.02, 0.6, t)
        o2.connect(g2)
        g2.connect(out)
        o.start(t)
        o2.start(t)
        o.stop(t + 1.8)
        o2.stop(t + 1.2)
        break
      }
      case 'env': {
        // breathy sine swell: slow attack with ~0.2Hz breath wobble, long soft release
        const o = ctx.createOscillator()
        o.type = 'sine'
        o.frequency.value = f
        const lfo = ctx.createOscillator()
        lfo.type = 'sine'
        lfo.frequency.value = 0.2
        const lfoGain = ctx.createGain()
        lfoGain.gain.value = 14 // ±14 cents of breath
        lfo.connect(lfoGain)
        lfoGain.connect(o.detune)
        const g = ctx.createGain()
        this.env(g, vel * 0.18, 0.14, 0.28, 0.8, t)
        const flt = this.warmFilter(900)
        o.connect(flt)
        flt.connect(g)
        g.connect(out)
        o.start(t)
        lfo.start(t)
        o.stop(t + 1.8)
        lfo.stop(t + 1.8)
        break
      }
      case 'bio': {
        // two-tone glass tap: fundamental + soft octave, short hold
        const o = ctx.createOscillator()
        o.type = 'sine'
        o.frequency.value = f
        const g = ctx.createGain()
        this.env(g, vel * 0.2, 0.08, 0.05, 0.7, t)
        const flt = this.warmFilter(1600)
        o.connect(flt)
        flt.connect(g)
        g.connect(out)
        const o2 = ctx.createOscillator()
        o2.type = 'sine'
        o2.frequency.value = f * 2
        const g2 = ctx.createGain()
        this.env(g2, vel * 0.07, 0.08, 0.03, 0.5, t)
        o2.connect(g2)
        g2.connect(out)
        o.start(t)
        o2.start(t)
        o.stop(t + 1.4)
        o2.stop(t + 1.0)
        break
      }
      case 'habitat': {
        // warm plucked dyad: triangle pair locked a third apart
        for (const ratio of [1, 1.26]) {
          const o = ctx.createOscillator()
          o.type = 'triangle'
          o.frequency.value = f * ratio
          const g = ctx.createGain()
          this.env(g, vel * 0.14, 0.08, 0.06, 0.9, t)
          const flt = this.warmFilter(1200)
          o.connect(flt)
          flt.connect(g)
          g.connect(out)
          o.start(t)
          o.stop(t + 1.6)
        }
        break
      }
      case 'global': {
        // Pelog-inspired plucked harmonic: detuned triangle pair
        for (const det of [0, 1.007]) {
          const o = ctx.createOscillator()
          o.type = 'triangle'
          o.frequency.value = det === 0 ? f : f * det
          const g = ctx.createGain()
          this.env(g, vel * 0.16, 0.08, 0.05, 1.0, t)
          const flt = this.warmFilter(1200)
          o.connect(flt)
          flt.connect(g)
          g.connect(out)
          o.start(t)
          o.stop(t + 1.6)
        }
        break
      }
    }
  }

  /** Play the photo's color-derived chord (map pin taps / archive replay). */
  playChord(velocity = 1): void {
    if (!this.ctx) return
    this.cancelChord()
    this.playChime(0, 0.8 * velocity)
    this.chordTimers = [2, 4].map((degree, i) =>
      window.setTimeout(() => this.playChime(degree, (0.68 - i * 0.12) * velocity), (i + 1) * 90))
  }

  cancelChord(): void {
    this.chordTimers.forEach((timer) => window.clearTimeout(timer))
    this.chordTimers = []
  }

  /* ----------------------------------------------- sampled accompaniment */

  startAmbient(): void {
    if (!this.ctx || this.ambientGain) return
    const out = this.ctx.createGain()
    out.connect(this.padBus!)
    this.ambientGain = out
    void Promise.all([this.loadInstrument('piano'), this.loadInstrument(TIMBRE_INSTRUMENT[this.timbre])]).then(() => {
      if (this.ambientGain === out) this.playAmbientBar(out, 0, this.ctx!.currentTime + 0.04)
    })
  }

  stopAmbient(): void {
    if (this.ambientTimer !== null) {
      clearTimeout(this.ambientTimer)
      this.ambientTimer = null
    }
    const out = this.ambientGain
    if (!out) return
    this.ambientGain = null
    out.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.08)
    window.setTimeout(() => out.disconnect(), 400)
  }

  get ambientRunning(): boolean {
    return this.ambientGain !== null
  }

  private playAmbientBar(out: GainNode, bar: number, start: number): void {
    const now = this.ctx!.currentTime
    const t = Math.max(start, now + 0.04)
    const beat = 60 / this.bpm
    const progression = PROGRESSIONS[this.scaleName] ?? PROGRESSIONS.Dmaj9
    const phraseBar = bar % 8
    const cadence = [0, 1, 2, 1, 0, 2, 1, 0]
    const chord = progression[cadence[phraseBar]]
    const lead = TIMBRE_INSTRUMENT[this.timbre]
    const backing = this.sampleBuffers.piano ? 'piano' : lead
    const melody = this.sampleBuffers[lead] ? lead : backing
    const profile = PERFORMANCE[this.timbre]
    const mood = MOOD[this.arrangement.vibe]
    const energy = this.arrangement.energy ?? 0.5
    const density = Math.max(0.15, Math.min(1, mood.density + (energy - 0.5) * 0.48))
    const accent = mood.gain * (0.94 + energy * 0.12)
    const variation = ((Math.imul(this.arrangement.seed ^ (phraseBar + 1), 2654435761) >>> 0) % 100) / 100
    const ending = phraseBar === 3 || phraseBar === 7

    this.playSample(backing, chord[0], 0.58 * accent, t, out)
    if (!ending) this.playSample(backing, chord[1], 0.34 * accent, t + beat, out)
    this.playSample(backing, chord[2], 0.42 * accent, t + beat * 1.5, out)
    if (!ending && (phraseBar === 0 || variation < density)) {
      this.playSample(backing, chord[1], 0.30 * accent, t + beat * 3, out)
    }

    // The second half answers the opening motif. Cadences leave the last beat open.
    profile.beats.forEach((placement, index) => {
      if (ending && index > 0) return
      if (index === 2 && phraseBar !== 0 && variation > density) return
      const tone = ending ? 0 : profile.tones[phraseBar >= 4 ? (index + 1) % 3 : index]
      const register = phraseBar === 6 && index === 0 && variation < density && melody !== 'guitar-nylon'
        ? profile.register + 12 : profile.register
      this.playSample(melody, chord[tone] + register, (0.47 - index * 0.06) * accent, t + beat * placement, out)
    })

    const next = t + beat * 4
    // Schedule ahead on the audio clock so timer jitter doesn't shift the beat.
    this.ambientTimer = window.setTimeout(() => this.playAmbientBar(out, bar + 1, next),
      Math.max(0, (next - now - 0.15) * 1000))
  }

  async playJourney(plan: JourneyPlan, onChapter: (index: number) => void, onEnd: () => void): Promise<void> {
    this.stopJourney()
    this.stopAmbient()
    this.cancelChord()
    if (!plan.chapters.length) return
    const session: NonNullable<SynesthesiaEngine['journey']> = { sources: [] }
    this.journey = session
    try {
      await this.unlock()
      await Promise.all([this.loadInstrument('piano'), ...plan.chapters.map((card) => this.loadInstrument(TIMBRE_INSTRUMENT[card.major]))])
      if (this.journey !== session) return
      const ctx = this.ctx!
      const out = ctx.createGain()
      // Match the perceived level of the diary mix while keeping its soft note attacks.
      out.gain.value = 6.5
      out.connect(this.padBus!)
      session.output = out
      const start = ctx.currentTime + 0.12
      const beatLength = 60 / plan.tempo
      for (const note of plan.notes) {
        const instrument = note.voice === 'backing' ? 'piano' : TIMBRE_INSTRUMENT[note.voice]
        const source = this.playSample(this.sampleBuffers[instrument] ? instrument : 'piano', note.midi, note.velocity, start + note.beat * beatLength, out)
        if (source) session.sources.push(source)
      }
      if (!session.sources.length) throw new Error('Journey samples unavailable')
      const duration = plan.chapters.length * plan.beatsPerChapter * beatLength
      let last = -1
      session.timer = window.setInterval(() => {
        const elapsed = ctx.currentTime - start
        if (elapsed >= duration + 1.25) {
          this.stopJourney()
          onEnd()
        } else if (elapsed >= 0) {
          const chapter = Math.min(plan.chapters.length - 1, Math.floor(elapsed / (plan.beatsPerChapter * beatLength)))
          if (chapter !== last) onChapter(last = chapter)
        }
      }, 80)
    } catch (error) {
      if (this.journey !== session) return
      this.stopJourney()
      throw error
    }
  }

  stopJourney(): void {
    const session = this.journey
    if (!session) return
    this.journey = null
    window.clearInterval(session.timer)
    const now = this.ctx?.currentTime ?? 0
    session.output?.gain.setTargetAtTime(0, now, 0.035)
    session.sources.forEach((source) => {
      // Ended sources accept a replacement stop time without restarting.
      source.stop(now + 0.16)
    })
    window.setTimeout(() => session.output?.disconnect(), 180)
  }

  /* --------------------------------------------------- atmosphere layers */

  setAtmosphere(id: AtmosId, on: boolean): void {
    if (!this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime
    if (on && !this.atmosGains[id]) {
      const gains: GainNode[] = []
      const sources: AudioScheduledSourceNode[] = []
      const target: Record<AtmosId, number> = { mist: 0.05, golden: 0.035, rain: 0.055 }
      switch (id) {
        case 'mist': {
          // slow drifting low mist
          const src = ctx.createBufferSource()
          src.buffer = this.noiseBuf
          src.loop = true
          const flt = ctx.createBiquadFilter()
          flt.type = 'lowpass'
          flt.frequency.value = 420
          flt.Q.value = 0.7
          const g = ctx.createGain()
          g.gain.value = 0
          g.gain.setTargetAtTime(target.mist, t, 1.2)
          const lfo = ctx.createOscillator()
          lfo.frequency.value = 0.08
          const lg = ctx.createGain()
          lg.gain.value = target.mist * 0.5
          lfo.connect(lg)
          lg.connect(g.gain)
          lfo.start()
          src.connect(flt)
          flt.connect(g)
          g.connect(this.atmosBus!)
          src.start()
          gains.push(g)
          sources.push(src, lfo)
          break
        }
        case 'golden': {
          // warm sunset shimmer: soft high-register sparkle + warm air
          const src = ctx.createBufferSource()
          src.buffer = this.noiseBuf
          src.loop = true
          const flt = ctx.createBiquadFilter()
          flt.type = 'bandpass'
          flt.frequency.value = 1900
          flt.Q.value = 0.8
          const g = ctx.createGain()
          g.gain.value = 0
          g.gain.setTargetAtTime(target.golden, t, 1)
          src.connect(flt)
          flt.connect(g)
          g.connect(this.atmosBus!)
          src.start()
          gains.push(g)
          sources.push(src)
          const timer = window.setInterval(() => {
            if (this.ctx && this.atmosGains['golden']) {
              const deg = 5 + Math.floor(Math.random() * 4)
              this.playChime(deg, 0.25)
            }
          }, 3400)
          this.atmosTimers['golden'] = timer
          break
        }
        case 'rain': {
          const src = ctx.createBufferSource()
          src.buffer = this.noiseBuf
          src.loop = true
          const flt = ctx.createBiquadFilter()
          flt.type = 'highpass'
          flt.frequency.value = 900
          flt.Q.value = 0.7
          // warm papery bandpass: tame the top so rain isn't harsh laptop hiss
          const lp = ctx.createBiquadFilter()
          lp.type = 'lowpass'
          lp.frequency.value = 2400
          lp.Q.value = 0.7
          const g = ctx.createGain()
          g.gain.value = 0
          g.gain.setTargetAtTime(target.rain, t, 0.9)
          src.connect(flt)
          flt.connect(lp)
          lp.connect(g)
          g.connect(this.atmosBus!)
          src.start()
          gains.push(g)
          sources.push(src)
          const timer = window.setInterval(() => {
            if (this.ctx && this.atmosGains['rain'] && Math.random() < 0.7) {
              this.droplet()
            }
          }, 900)
          this.atmosTimers['rain'] = timer
          break
        }
      }
      this.atmosGains[id] = gains
      this.atmosSources[id] = sources
    } else if (!on && this.atmosGains[id]) {
      for (const g of this.atmosGains[id]!) g.gain.setTargetAtTime(0.0001, t, 0.6)
      // stop the looping sources after the fade so they don't run forever
      for (const s of this.atmosSources[id] ?? []) {
        try {
          s.stop(ctx.currentTime + 1)
        } catch {
          /* already stopped */
        }
      }
      delete this.atmosSources[id]
      const timer = this.atmosTimers[id]
      if (timer !== undefined) {
        clearInterval(timer)
        delete this.atmosTimers[id]
      }
      delete this.atmosGains[id]
    }
  }

  private droplet(_cb?: (t: number) => void): void {
    if (!this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const f = 800 + Math.random() * 1400
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(f * 1.6, t)
    o.frequency.exponentialRampToValueAtTime(f, t + 0.08)
    const g = ctx.createGain()
    this.env(g, 0.05, 0.08, 0.02, 0.5, t)
    o.connect(g)
    g.connect(this.atmosBus!)
    o.start(t)
    o.stop(t + 1)
  }
}

export const engine = new SynesthesiaEngine()

/* ------------------------------------------- 3s ambient energy capture */

export interface AmbientResult {
  ok: boolean
  level: number // 0..1
}

/** Measure ambient energy for 3 s via getUserMedia + AnalyserNode. */
export async function captureAmbientEnergy(onProgress?: (p: number) => void, signal?: AbortSignal): Promise<AmbientResult> {
  let stream: MediaStream | undefined
  let ctx: AudioContext | undefined
  const stop = () => stream?.getTracks().forEach((track) => track.stop())
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    signal?.throwIfAborted()
    signal?.addEventListener('abort', stop, { once: true })
    ctx = new AudioContext()
    await ctx.resume()
    const src = ctx.createMediaStreamSource(stream)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 512
    src.connect(analyser)
    const buf = new Uint8Array(analyser.fftSize)
    const started = performance.now()
    let sum = 0
    let n = 0
    await new Promise<void>((resolve) => {
      const tick = () => {
        if (signal?.aborted) return resolve()
        analyser.getByteTimeDomainData(buf)
        let rms = 0
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128
          rms += v * v
        }
        rms = Math.sqrt(rms / buf.length)
        sum += rms
        n++
        onProgress?.(Math.min(1, (performance.now() - started) / 3000))
        if (performance.now() - started < 3000) requestAnimationFrame(tick)
        else resolve()
      }
      tick()
    })
    signal?.throwIfAborted()
    // normalize: typical quiet indoor RMS ~0.02-0.1 → map to 0.2-0.9
    const avg = sum / Math.max(1, n)
    const level = Math.min(1, Math.max(0.15, avg * 6))
    return { ok: true, level }
  } catch {
    // graceful silent fallback: permission denied or unsupported
    return { ok: false, level: 0.42 }
  } finally {
    signal?.removeEventListener('abort', stop)
    stop()
    if (ctx) void ctx.close()
  }
}
```

## FILE: src/utils/journey.ts
```
import type { MajorId, MemoryCard } from '../data/echoes'

export interface JourneyNote {
  beat: number
  midi: number
  velocity: number
  voice: MajorId | 'backing'
}

export interface JourneyPlan {
  chapters: MemoryCard[]
  tempo: number
  beatsPerChapter: number
  notes: JourneyNote[]
}

const HARMONY = [[50, 57, 61, 66], [47, 54, 57, 62], [43, 50, 57, 66], [45, 52, 59, 64]]
const ENDING = [50, 57, 62, 66]
const MOTIF = [66, 64, 62, 69]
const TIMING = [0.5, 1.25, 2.5, 3.25]

export function arrangeJourney(cards: MemoryCard[]): JourneyPlan {
  const ordered = [...cards].sort((a, b) => a.createdAt - b.createdAt)
  const middle = Math.floor(ordered.length / 2)
  const ends = [ordered[0]?.zone, ordered[ordered.length - 1]?.zone]
  const otherPlaces = ordered.slice(1, -1)
    .map((card, index) => ({ card, distance: Math.abs(index + 1 - middle) }))
    .filter(({ card }) => !ends.includes(card.zone))
    .sort((a, b) => a.distance - b.distance)
  const chapters = ordered.length <= 3 ? ordered : [ordered[0], otherPlaces[0]?.card ?? ordered[middle], ordered[ordered.length - 1]]
  const tempo = chapters.length ? Math.round(Math.min(84, Math.max(67, chapters.reduce((total, card) => total + card.bpm, 0) / chapters.length))) : 74
  const notes: JourneyNote[] = []
  chapters.forEach((card, index) => {
    const intensity = card.vibe === 'spark' ? 1.1 : card.vibe === 'homesick' ? 0.83 : 1
    const last = index === chapters.length - 1
    HARMONY.forEach((voicing, bar) => {
      const beat = index * 16 + bar * 4
      const chord = last && bar === 3 ? ENDING : voicing
      const backingBeats = [0, 0.75, 1.5, 2.25]
      backingBeats.forEach((offset, i) => {
        notes.push({ beat: beat + offset, midi: chord[i], velocity: (i === 0 ? 0.48 : 0.32) * intensity, voice: 'backing' })
      })
      if (bar === 0) {
        MOTIF.forEach((midi, i) => notes.push({
          beat: beat + TIMING[i], midi: midi + (card.major === 'habitat' || card.major === 'other' ? -12 : 0),
          velocity: (0.49 - i * 0.046) * intensity, voice: card.major,
        }))
      } else if (bar === 1) {
        const answer = card.seed % 2 === 0 ? [62, 66, 69] : [66, 62, 57]
        answer.forEach((midi, i) => notes.push({ beat: beat + 0.5 + i * 1.05, midi, velocity: 0.35 * intensity, voice: card.major }))
      } else if (bar === 2) {
        const variation = [66, 64, 62]
        variation.forEach((midi, i) => notes.push({ beat: beat + TIMING[i], midi, velocity: 0.38 * intensity, voice: card.major }))
      } else {
        notes.push({ beat: beat + 0.5, midi: last ? 62 : 64, velocity: 0.46 * intensity, voice: card.major })
        if (last) notes.push({ beat: beat + 2.75, midi: 74, velocity: 0.28, voice: card.major })
      }
    })
  })
  return { chapters, tempo, beatsPerChapter: 16, notes }
}
```

## FILE: src/utils/memory.ts
```
import { MAJORS, VIBES, ZONES, type MemoryCard } from '../data/echoes'
import { PRESETS, loadImageFromSrc } from './presets'

export async function loadMemoryPhoto(card: MemoryCard): Promise<HTMLImageElement | null> {
  for (const src of new Set([card.photoSrc, card.thumb])) {
    if (!src) continue
    const image = await loadImageFromSrc(src).catch(() => null)
    if (image) return image
  }
  return null
}

export type SharedMemory = MemoryCard | 'invalid' | null
const SCALES = ['Dmaj9', 'G6', 'Fmaj7', 'Cmaj9', 'Amin11', 'Pelog']
const LAYERS = ['mist', 'golden', 'rain'] as const

export function sharedMemoryUrl(card: MemoryCard): string | null {
  if (card.legacyPreview || !MAJORS.some(({ id }) => id === card.major)) return null
  const preset = PRESETS.find(({ src }) => card.photoSrc === src || card.photoSrc === new URL(src, location.origin).href)
  if (!preset) return null

  const url = new URL(location.pathname, location.origin)
  const data = [
    1, preset.id, card.zone, card.major, card.vibe, card.seed.toString(36), card.scaleName,
    card.bpm, Math.round(card.warmth * 100), card.palette.map((color) => color.replace('#', '')).join(''),
    card.atmospheres ? LAYERS.reduce((mask, layer, i) => mask | (card.atmospheres?.includes(layer) ? 1 << i : 0), 0) : '-',
  ]
  url.hash = new URLSearchParams({ memory: data.join('.') }).toString()
  return url.href
}

export function readSharedMemory(): SharedMemory {
  const token = new URLSearchParams(location.hash.slice(1)).get('memory')
  if (token === null) return null
  if (token.length > 180) return 'invalid'
  const parts = token.split('.')
  const [version, presetId, zoneId, majorId, vibeId, seedText, scaleName, tempoText, warmthText, colors, mask] = parts
  const preset = PRESETS.find(({ id }) => id === presetId)
  const zone = ZONES.find(({ id }) => id === zoneId)
  const major = MAJORS.find(({ id }) => id === majorId)
  const vibe = VIBES.find(({ id }) => id === vibeId)
  const bpm = Number(tempoText)
  const warmth = Number(warmthText)
  const seed = parseInt(seedText, 36)
  if (parts.length !== 11 || version !== '1' || !preset || !zone || !major || !vibe || !SCALES.includes(scaleName)
    || !/^[a-z0-9]{1,7}$/.test(seedText) || seed > 2147483647
    || !/^\d{2,3}$/.test(tempoText) || bpm < 45 || bpm > 120
    || !/^\d{1,3}$/.test(warmthText) || warmth > 100
    || !/^(?:[0-9a-f]{6}){1,3}$/i.test(colors) || !/^[-0-7]$/.test(mask)) return 'invalid'
  return {
    id: `shared-${token}`, createdAt: Date.now(), zone: zone.id, major: major.id, vibe: vibe.id,
    note: '', hometown: '', photoSrc: preset.src, thumb: preset.src, seed, scaleName, bpm, warmth: warmth / 100,
    palette: (colors.match(/.{6}/g) ?? []).map((color) => `#${color}`),
    atmospheres: mask === '-' ? undefined : LAYERS.filter((_, i) => (Number(mask) & (1 << i)) !== 0),
    ambient: 0, ambientRecorded: false,
  }
}
```

## FILE: src/utils/postcard.ts
```
/**
 * postcard.ts — 1080×1440 editorial keepsake PNG compositor.
 * Uses strictly same-origin pixel data (dataURL / local preset images),
 * so canvas.toDataURL() never taints.
 */

import type { MemoryCard } from '../data/echoes'
import { arrangementTempo, scaleLabel, zoneById } from '../data/echoes'

const W = 1080
const H = 1440

/** deterministic pseudo-random from seed for reproducible paper texture */
function seeded(seed: number): () => number {
  let s = seed || 1
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  if (ctx.measureText('…').width > maxWidth) return ''
  const chars = Array.from(text)
  while (chars.length && ctx.measureText(chars.join('') + '…').width > maxWidth) chars.pop()
  return chars.join('').trimEnd() + '…'
}

/**
 * Greedy measureText-based line breaking. Latin words stay unbroken;
 * CJK text may break between any characters. Renders at most maxLines —
 * any overflow is indicated with an ellipsis instead of silent truncation.
 */
function wrapNoteText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  // tokenize: CJK/fullwidth chars are individual tokens; latin runs stay whole words
  const tokens: string[] = []
  let latin = ''
  const isCJK = (ch: string) => /[\u2E80-\u9FFF\uF900-\uFAFF\u3000-\u303F\uFF00-\uFFEF“”‘’]/.test(ch)
  for (const ch of text) {
    if (isCJK(ch)) {
      if (latin) tokens.push(latin)
      latin = ''
      tokens.push(ch)
    } else if (ch === ' ') {
      if (latin) tokens.push(latin)
      latin = ''
      tokens.push(' ')
    } else {
      latin += ch
    }
  }
  if (latin) tokens.push(latin)

  const lines: string[] = []
  let line = ''
  let overflow = false
  for (const tok of tokens) {
    const candidate = line + tok
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line)
      if (lines.length === maxLines) {
        overflow = true
        break
      }
      line = tok.trimStart()
    } else {
      line = candidate
    }
  }
  if (overflow) {
    lines[lines.length - 1] = lines[lines.length - 1].trimEnd().replace(/[”.…]?$/, '…')
  } else if (line) {
    lines.push(line)
  }
  return lines.map((line) => fitText(ctx, line, maxWidth))
}

/** small same-origin jpeg thumb for archive persistence */
export function makeThumb(img: HTMLImageElement, w = 360): string {
  const h = Math.round((w * img.height) / img.width) || 480
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0, w, h)
  return canvas.toDataURL('image/jpeg', 0.72)
}

export function renderPostcard(card: MemoryCard, photo: HTMLImageElement | null, lang: 'zh' | 'en' = 'zh'): string {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const rnd = seeded(card.seed)

  const ink = '#25201F'
  const muted = '#695F59'
  const purple = '#60246C'
  const rule = '#D9CCC2'
  const margin = 76
  const contentWidth = W - margin * 2

  ctx.fillStyle = '#FAF8F4'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(37,32,31,0.04)'
  for (let i = 0; i < 2800; i++) ctx.fillRect(rnd() * W, rnd() * H, 1.2, 1.2)

  ctx.fillStyle = ink
  ctx.font = '700 68px "Noto Serif SC", Georgia, serif'
  ctx.fillText('清深拾光', margin, 115)
  ctx.textAlign = 'right'
  ctx.fillStyle = purple
  ctx.font = '600 25px "Noto Sans SC", sans-serif'
  ctx.fillText('TSINGHUA SIGS', W - margin, 81)
  ctx.fillStyle = muted
  ctx.font = '500 18px "JetBrains Mono", monospace'
  ctx.fillText('CAMPUS FIELD NOTES', W - margin, 113)
  ctx.fillStyle = rule
  ctx.fillRect(margin, 157, contentWidth, 2)

  const hasPhoto = photo?.complete && photo.naturalWidth > 0 && photo.naturalHeight > 0
  const scale = hasPhoto ? Math.min(contentWidth / photo.naturalWidth, 900 / photo.naturalHeight) : 1
  const photoWidth = hasPhoto ? Math.max(1, Math.round(photo.naturalWidth * scale)) : 0
  const photoHeight = hasPhoto ? Math.max(1, Math.round(photo.naturalHeight * scale)) : 0
  const photoY = 187 + Math.round((900 - photoHeight) * 0.39)
  if (hasPhoto) {
    ctx.drawImage(photo, Math.round((W - photoWidth) / 2), photoY, photoWidth, photoHeight)
  }

  const zone = zoneById(card.zone)
  const date = new Date(card.createdAt).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-GB', {
    year: 'numeric', month: 'long', day: 'numeric',
  })
  const captionY = photoY + photoHeight + (hasPhoto ? 44 : 0)
  ctx.textAlign = 'center'
  ctx.fillStyle = muted
  ctx.font = '500 24px "Noto Sans SC", sans-serif'
  ctx.fillText(`${lang === 'zh' ? zone.cn : zone.en}  ·  ${date}`, W / 2, captionY)

  const note = card.note?.trim()
  ctx.fillStyle = ink
  const reflectionSize = photoHeight < 620 ? 48 : 42
  const reflectionY = captionY + 66 + Math.max(0, 620 - photoHeight) * 0.28
  ctx.font = `500 ${reflectionSize}px "Noto Serif SC", Georgia, serif`
  const reflection = note
    ? (lang === 'zh' ? `「${note}」` : `“${note}”`)
    : (lang === 'zh' ? '清深的一刻，留在这里。' : 'A moment at SIGS, kept here.')
  for (const [index, line] of wrapNoteText(ctx, reflection, contentWidth - 28, 2).entries()) {
    ctx.fillText(line, W / 2, reflectionY + index * (reflectionSize + 10))
  }

  ctx.fillStyle = rule
  ctx.fillRect(margin, 1339, contentWidth, 2)
  ctx.textAlign = 'left'
  ctx.fillStyle = muted
  ctx.font = '500 21px "Noto Sans SC", sans-serif'
  const hometown = card.hometown?.trim()
  if (hometown) ctx.fillText(fitText(ctx, hometown, 475), margin, 1384)
  else ctx.fillText(lang === 'zh' ? '清深拾光' : 'SIGS Field-Note', margin, 1384)

  ctx.textAlign = 'right'
  ctx.fillStyle = purple
  ctx.font = '500 21px "JetBrains Mono", monospace'
  const bpm = card.ambientRecorded === undefined ? card.bpm : arrangementTempo(card.bpm, card.vibe)
  const signature = fitText(ctx, `${scaleLabel(card.scaleName)} · ${bpm} BPM`, 325)
  ctx.fillText(signature, W - margin, 1384)
  const signatureLeft = W - margin - ctx.measureText(signature).width
  card.palette.slice(0, 3).forEach((color, index) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(signatureLeft - 70 + index * 18, 1377, 6, 0, Math.PI * 2)
    ctx.fill()
  })

  return canvas.toDataURL('image/png')
}

export function downloadPostcard(dataURL: string, filename: string): void {
  const a = document.createElement('a')
  a.href = dataURL
  a.download = filename
  a.click()
}
```

## FILE: src/utils/presets.ts
```
/**
 * Preset photography & same-origin canvas safety.
 *
 * Presets try to load authentic local campus photos from /presets/*.jpg.
 * If a file is missing, a high-resolution atmospheric photographic scene
 * (gradient sky + optical bokeh + film grain, generated offscreen) is
 * returned instead — so canvas.toDataURL() NEVER fails or CORS-taints.
 */

export interface ScenePreset {
  id: string
  cn: string
  en: string
  zone: import('../data/echoes').ZoneId
  src: string
  /** photographic sky gradient stops, top -> bottom */
  grad: string[]
  /** dominant light source color (radial glow) */
  glow: string
  glowPos: [number, number] // 0..1 normalized
  bokeh: string[]
  mood: 'warm' | 'cool' | 'dusk' | 'night'
  /** flagged: current photo reads stock/AI — desaturate toward the warm palette
      until a real campus photo replaces it before the demo video */
  softTone?: boolean
}

export const PRESETS: ScenePreset[] = [
  {
    id: 'dasha', cn: '大沙河畔 · 晨光黑天鹅', en: 'Dasha River Dawn', zone: 'dasha',
    src: '/presets/dasha-river.jpg',
    grad: ['#F8E8D0', '#F3C98B', '#A9C6D6', '#5C88A3'],
    glow: '#FFE9C4', glowPos: [0.28, 0.3],
    bokeh: ['#FFE9C4', '#F3C98B', '#D9EAF2'], mood: 'warm',
  },
  {
    id: 'info', cn: '信息大楼 · 凌晨一点灵感', en: 'Info Building 1 AM', zone: 'info',
    src: '/presets/info-building.jpg',
    grad: ['#10141F', '#1F2940', '#31405F', '#46587E'],
    glow: '#F0B25C', glowPos: [0.62, 0.42],
    bokeh: ['#F0B25C', '#7A93B8', '#2A3852'], mood: 'night',
  },
  {
    id: 'lychee', cn: '荔枝林道 · 午后微风', en: 'Lychee Grove Afternoon', zone: 'lychee', softTone: true,
    src: '/presets/lychee-grove.jpg',
    grad: ['#F2F7E8', '#DFF0DC', '#BFE0BC', '#7FA97C'],
    glow: '#FFF3D6', glowPos: [0.7, 0.22],
    bokeh: ['#FFF3D6', '#E8B84B', '#8FBE8F'], mood: 'warm',
  },
  {
    id: 'rooftop', cn: '国际一期 · 黄昏天台', en: 'Dorm Rooftop Sunset', zone: 'dorms', softTone: true,
    src: '/presets/dorm-rooftop.jpg',
    grad: ['#FBE3C2', '#F2A65E', '#E05A2B', '#5A4C7D'],
    glow: '#FFD9A0', glowPos: [0.5, 0.55],
    bokeh: ['#FFD9A0', '#F2A65E', '#C97BA0'], mood: 'dusk',
  },
]

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/**
 * High-resolution atmospheric photographic gradient + optical bokeh + film
 * grain offscreen generator. Purely procedural sky/light — no fake buildings.
 */
export function generateAtmosphericFallback(preset: ScenePreset, w = 960, h = 1280): string {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  // photographic vertical sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  preset.grad.forEach((c, i) => sky.addColorStop(i / (preset.grad.length - 1), c))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  // dominant light-source radial glow
  const gx = preset.glowPos[0] * w
  const gy = preset.glowPos[1] * h
  const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, h * 0.55)
  glow.addColorStop(0, hexA(preset.glow, 0.85))
  glow.addColorStop(0.35, hexA(preset.glow, 0.3))
  glow.addColorStop(1, hexA(preset.glow, 0))
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)

  // atmospheric haze band near the light source
  const haze = ctx.createRadialGradient(gx, gy * 1.2, 0, gx, gy * 1.2, w * 0.8)
  haze.addColorStop(0, hexA('#FFFFFF', 0.18))
  haze.addColorStop(1, hexA('#FFFFFF', 0))
  ctx.fillStyle = haze
  ctx.fillRect(0, 0, w, h)

  // optical bokeh discs (soft depth-of-field light orbs)
  for (let i = 0; i < 26; i++) {
    const bx = Math.random() * w
    const by = Math.random() * h * 0.75
    const r = 18 + Math.random() * 90
    const color = preset.bokeh[Math.floor(Math.random() * preset.bokeh.length)]
    const orb = ctx.createRadialGradient(bx, by, 0, bx, by, r)
    orb.addColorStop(0.4, hexA(color, 0.16 + Math.random() * 0.14))
    orb.addColorStop(1, hexA(color, 0))
    ctx.fillStyle = orb
    ctx.beginPath()
    ctx.arc(bx, by, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // subtle horizon band (photographic depth, not a building)
  const hy = h * (0.68 + Math.random() * 0.08)
  const band = ctx.createLinearGradient(0, hy - 40, 0, hy + 90)
  band.addColorStop(0, hexA(preset.grad[3], 0))
  band.addColorStop(0.5, hexA(preset.grad[3], 0.35))
  band.addColorStop(1, hexA(preset.grad[3], 0.15))
  ctx.fillStyle = band
  ctx.fillRect(0, hy - 40, w, 130)

  // vignette
  const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.75)
  vig.addColorStop(0, 'rgba(0,0,0,0)')
  vig.addColorStop(1, 'rgba(0,0,0,0.18)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, w, h)

  // film grain
  const grainData = ctx.createImageData(w, h)
  for (let i = 0; i < grainData.data.length; i += 4) {
    const v = Math.random() * 255
    grainData.data[i] = v
    grainData.data[i + 1] = v
    grainData.data[i + 2] = v
    grainData.data[i + 3] = 14
  }
  ctx.putImageData(blendGrain(ctx, grainData, w, h), 0, 0)

  return canvas.toDataURL('image/jpeg', 0.9)
}

/** multiply-blend grain over the current canvas without destroying it */
function blendGrain(ctx: CanvasRenderingContext2D, grain: ImageData, w: number, h: number): ImageData {
  const base = ctx.getImageData(0, 0, w, h)
  for (let i = 0; i < base.data.length; i += 4) {
    const g = grain.data[i] / 255
    base.data[i] = base.data[i] * (1 - g * 0.06) + 255 * g * 0.06
    base.data[i + 1] = base.data[i + 1] * (1 - g * 0.06) + 255 * g * 0.06
    base.data[i + 2] = base.data[i + 2] * (1 - g * 0.06) + 255 * g * 0.06
  }
  return base
}

function hexA(hex: string, alpha: number): string {
  const n = hex.replace('#', '')
  const r = parseInt(n.slice(0, 2), 16)
  const g = parseInt(n.slice(2, 4), 16)
  const b = parseInt(n.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

/**
 * Resolve a preset into a same-origin HTMLImageElement.
 * Falls back to the atmospheric generator when /presets/*.jpg is missing.
 */
export async function resolvePresetImage(preset: ScenePreset): Promise<HTMLImageElement> {
  try {
    const img = await loadImage(preset.src)
    return img
  } catch {
    const dataURL = generateAtmosphericFallback(preset)
    return loadImage(dataURL)
  }
}

export function loadImageFromSrc(src: string): Promise<HTMLImageElement> {
  return loadImage(src)
}
```

## FILE: src/data/echoes.ts
```
/* ------------------------------------------------------------------ types */

export type ParticleStyle = 'ai' | 'design' | 'marine' | 'materials' | 'env' | 'bio' | 'habitat' | 'global'
export type MajorId = ParticleStyle | 'systems' | 'management' | 'other'
export type ZoneId = 'dasha' | 'info' | 'lychee' | 'dorms' | 'sports' | 'hbuilding' | 'metro'
export type VibeId = 'focus' | 'chill' | 'spark' | 'homesick'

export interface MajorDef {
  id: MajorId
  particles: ParticleStyle
  cn: string
  en: string
  physicsCN: string
  physicsEN: string
  timbreCN: string
  timbreEN: string
}

export interface ZoneDef {
  id: ZoneId
  cn: string
  en: string
  mapX: number
  mapY: number
}

export interface VibeDef {
  id: VibeId
  cn: string
  en: string
}

export interface MemoryCard {
  id: string
  createdAt: number
  zone: ZoneId
  major: MajorId
  vibe: VibeId
  note: string
  hometown: string
  photoSrc: string // full dataURL / objectURL (session); thumb persisted
  thumb: string // small same-origin jpeg dataURL for archive + re-export
  palette: string[]
  scaleName: string
  bpm: number
  warmth: number
  seed: number
  ambient: number // measured energy or legacy fallback
  atmospheres?: Array<'mist' | 'golden' | 'rain'>
  legacyPreview?: boolean
  ambientRecorded?: boolean // older archives cannot distinguish measurements from fallback
}

export interface EchoPin {
  id: string
  name: string
  hometown: string
  major: MajorId
  zone: ZoneId
  note: string
  culturalCN: string
  culturalEN: string
  palette: string[]
  scaleName: string
  bpm: number
  thumb?: string
  createdAt: number
  user?: boolean
}

/* ------------------------------------------------------------- definitions */

// Creative sound families informed by the SIGS graduate admissions catalog.
export const MAJORS: MajorDef[] = [
  { id: 'ai', particles: 'ai', cn: '人工智能、计算与数据', en: 'AI, Computing & Data', physicsCN: '发光节点晶格', physicsEN: 'Luminous nodes', timbreCN: '钢片琴 · 清亮分句', timbreEN: 'Celesta · bright phrases' },
  { id: 'design', particles: 'design', cn: '设计与创意媒体', en: 'Design & Creative Media', physicsCN: '画意光带', physicsEN: 'Painterly ribbons', timbreCN: '钢琴 · 流动旋律', timbreEN: 'Piano · flowing melody' },
  { id: 'systems', particles: 'ai', cn: '电子与智能制造', en: 'Electronics & Intelligent Manufacturing', physicsCN: '发光节点晶格', physicsEN: 'Luminous nodes', timbreCN: '马林巴 · 切分节奏', timbreEN: 'Marimba · syncopated accents' },
  { id: 'materials', particles: 'materials', cn: '材料与化工', en: 'Materials & Chemical Engineering', physicsCN: '棱镜晶体碎屑', physicsEN: 'Crystalline shards', timbreCN: '马林巴 · 低音短句', timbreEN: 'Marimba · low-register figures' },
  { id: 'marine', particles: 'marine', cn: '海洋科学与技术', en: 'Ocean Science & Technology', physicsCN: '同心水波焦散', physicsEN: 'Concentric ripples', timbreCN: '颤音琴 · 舒展回声', timbreEN: 'Vibraphone · spaced echoes' },
  { id: 'env', particles: 'env', cn: '环境与能源', en: 'Environment & Energy', physicsCN: '漂浮苔绿孢子', physicsEN: 'Drifting spores', timbreCN: '钢琴 · 轻柔低音', timbreEN: 'Piano · soft lower register' },
  { id: 'bio', particles: 'bio', cn: '生物医学与生命科学', en: 'Biomedical & Life Sciences', physicsCN: '柔脉细胞光球', physicsEN: 'Pulsing cell orbs', timbreCN: '颤音琴 · 成对音符', timbreEN: 'Vibraphone · paired notes' },
  { id: 'habitat', particles: 'habitat', cn: '建筑与未来人居', en: 'Architecture & Future Habitat', physicsCN: '线框楼宇升起', physicsEN: 'Rising wireframes', timbreCN: '尼龙弦吉他 · 开放音程', timbreEN: 'Nylon guitar · open intervals' },
  { id: 'management', particles: 'habitat', cn: '管理、金融与物流', en: 'Management, Finance & Logistics', physicsCN: '线框楼宇升起', physicsEN: 'Rising wireframes', timbreCN: '钢琴 · 稳定节拍', timbreEN: 'Piano · grounded pulse' },
  { id: 'other', particles: 'global', cn: '跨学科与其他', en: 'Interdisciplinary / Other', physicsCN: '漂流金灯花瓣', physicsEN: 'Drifting lantern motes', timbreCN: '尼龙弦吉他 · 留白短句', timbreEN: 'Nylon guitar · sparse responses' },
]

const LEGACY_GLOBAL: MajorDef = { ...MAJORS[9], id: 'global' }

export function scaleLabel(id: string): string {
  return ({ Dmaj9: 'D major', G6: 'G major', Fmaj7: 'F major', Cmaj9: 'C major', Amin11: 'A modal', Pelog: 'Pelog-inspired' } as Record<string, string>)[id] ?? id
}

export const VIBES: VibeDef[] = [
  { id: 'focus', cn: '专注破题', en: 'Deep Focus' },
  { id: 'chill', cn: '放空解压', en: 'Decompress' },
  { id: 'spark', cn: '灵感迸发', en: 'Spark' },
  { id: 'homesick', cn: '想念家乡', en: 'Missing Home' },
]

export function arrangementTempo(baseBpm: number, vibe: VibeId): number {
  const factor = { focus: 1, chill: 0.91, spark: 1.07, homesick: 0.86 }[vibe] ?? 1
  return Math.round(baseBpm * factor)
}

export const ZONES: ZoneDef[] = [
  { id: 'dasha', cn: '大沙河畔', en: 'Dasha River', mapX: 74, mapY: 168 },
  { id: 'info', cn: '信息大楼', en: 'Info Building', mapX: 208, mapY: 96 },
  { id: 'lychee', cn: '荔枝林道', en: 'Lychee Grove', mapX: 92, mapY: 330 },
  { id: 'dorms', cn: '国际一期', en: 'Intl. Dorms', mapX: 322, mapY: 84 },
  { id: 'sports', cn: '运动场', en: 'Sports Field', mapX: 306, mapY: 418 },
  { id: 'hbuilding', cn: 'H 楼', en: 'H-Building', mapX: 262, mapY: 238 },
  { id: 'metro', cn: '大学城站', en: 'Univ. Town Metro', mapX: 122, mapY: 462 },
]

export const zoneById = (id: ZoneId): ZoneDef => ZONES.find((z) => z.id === id) ?? ZONES[0]
export const majorById = (id: MajorId): MajorDef => id === 'global' ? LEGACY_GLOBAL : MAJORS.find((m) => m.id === id) ?? MAJORS[0]
export const vibeById = (id: VibeId): VibeDef => VIBES.find((v) => v.id === id) ?? VIBES[0]

/* --------------------------------------------------- 10 seed echo pins */

export const SEED_ECHOES: EchoPin[] = [
  {
    id: 'seed-1', name: '示例 01', hometown: '', major: 'ai', zone: 'dasha',
    note: '晨光在水面慢慢散开，黑天鹅从倒影里游过。',
    culturalCN: '晨光在水面慢慢散开，黑天鹅从倒影里游过。',
    culturalEN: 'Morning light unwinds on the river as a black swan crosses its reflection.',
    palette: ['#F3C98B', '#8FB6C9', '#5C88A3'], scaleName: 'Dmaj9', bpm: 76, createdAt: 1735600000000,
  },
  {
    id: 'seed-2', name: '示例 02', hometown: '', major: 'marine', zone: 'dasha',
    note: '风过河面，细小的波纹一圈一圈走远。',
    culturalCN: '风过河面，细小的波纹一圈一圈走远。',
    culturalEN: 'A breeze sends small ripples across the river.',
    palette: ['#7FB3D5', '#3E6E8E', '#D9EAF2'], scaleName: 'Cmaj9', bpm: 68, createdAt: 1735600800000,
  },
  {
    id: 'seed-3', name: '示例 03', hometown: '', major: 'materials', zone: 'lychee',
    note: '荔枝树的影子落在小径上，随晚风轻轻移动。',
    culturalCN: '荔枝树的影子落在小径上，随晚风轻轻移动。',
    culturalEN: 'Lychee-leaf shadows drift across the path in the evening breeze.',
    palette: ['#BFE0BC', '#F6E3B0', '#8FBE8F'], scaleName: 'G6', bpm: 72, createdAt: 1735601600000,
  },
  {
    id: 'seed-4', name: '示例 04', hometown: '', major: 'ai', zone: 'info',
    note: '夜色里的窗格排列成一行，只有一扇窗留着暖光。',
    culturalCN: '夜色里的窗格排列成一行，只有一扇窗留着暖光。',
    culturalEN: 'In a row of dark windows, a single pane holds warm light.',
    palette: ['#F0B25C', '#2A3852', '#7A93B8'], scaleName: 'Fmaj7', bpm: 78, createdAt: 1735602400000,
  },
  {
    id: 'seed-5', name: '示例 05', hometown: '', major: 'habitat', zone: 'info',
    note: '从路口回望，楼里的灯渐渐融进了夜色。',
    culturalCN: '从路口回望，楼里的灯渐渐融进了夜色。',
    culturalEN: 'From the corner, the building lights seem to dissolve into the night.',
    palette: ['#C8C4BA', '#4A5568', '#E05A2B'], scaleName: 'Amin11', bpm: 84, createdAt: 1735603200000,
  },
  {
    id: 'seed-6', name: '示例 06', hometown: '', major: 'global', zone: 'dorms',
    note: '天台的晚风很轻，天边还剩一线橙色。',
    culturalCN: '天台的晚风很轻，天边还剩一线橙色。',
    culturalEN: 'A light breeze crosses the rooftop under the last strip of orange sky.',
    palette: ['#FFD9A0', '#E05A2B', '#5A4C7D'], scaleName: 'Pelog', bpm: 70, createdAt: 1735604000000,
  },
  {
    id: 'seed-7', name: '示例 07', hometown: '', major: 'design', zone: 'lychee',
    note: '碎光穿过荔枝叶，沿着脚下的小路跳动。',
    culturalCN: '碎光穿过荔枝叶，沿着脚下的小路跳动。',
    culturalEN: 'Sunlight slips through the lychee leaves and flickers across the path.',
    palette: ['#DFF0DC', '#E8B84B', '#6E8F5E'], scaleName: 'G6', bpm: 66, createdAt: 1735604800000,
  },
  {
    id: 'seed-8', name: '示例 08', hometown: '', major: 'env', zone: 'sports',
    note: '跑道尽头亮着灯，脚步和呼吸渐渐同拍。',
    culturalCN: '跑道尽头亮着灯，脚步和呼吸渐渐同拍。',
    culturalEN: 'Under the track lights, footsteps and breath settle into the same rhythm.',
    palette: ['#A8C6E0', '#E05A2B', '#3E4C5E'], scaleName: 'Cmaj9', bpm: 88, createdAt: 1735605600000,
  },
  {
    id: 'seed-9', name: '示例 09', hometown: '', major: 'global', zone: 'hbuilding',
    note: '走过 H 楼，远处的天光在玻璃上留了一会儿。',
    culturalCN: '走过 H 楼，远处的天光在玻璃上留了一会儿。',
    culturalEN: 'Passing H Building, the last of the daylight lingers in its windows.',
    palette: ['#5A4C7D', '#E8B84B', '#2A3852'], scaleName: 'Pelog', bpm: 74, createdAt: 1735606400000,
  },
  {
    id: 'seed-10', name: '示例 10', hometown: '', major: 'bio', zone: 'dorms',
    note: '宿舍走廊的灯亮了，傍晚像被折进一页纸里。',
    culturalCN: '宿舍走廊的灯亮了，傍晚像被折进一页纸里。',
    culturalEN: 'The dorm corridor lights come on, folding the evening into a page.',
    palette: ['#F6E3B0', '#E05A2B', '#8FBE8F'], scaleName: 'Fmaj7', bpm: 70, createdAt: 1735607200000,
  },
]

/* ------------------------------------------------------------ persistence */

const STORAGE_KEY = 'sigs_fieldnote_archive_v1'

interface ArchiveStore {
  cards: MemoryCard[]
  pins: EchoPin[]
}

export function loadArchive(): ArchiveStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { cards: [], pins: [] }
    const parsed = JSON.parse(raw) as Partial<ArchiveStore>
    return { cards: Array.isArray(parsed.cards) ? parsed.cards : [], pins: Array.isArray(parsed.pins) ? parsed.pins : [] }
  } catch {
    return { cards: [], pins: [] }
  }
}

export type SaveResult = 'saved' | 'thumbnails' | 'failed'

export function saveArchive(cards: MemoryCard[], pins: EchoPin[]): SaveResult {
  const write = (memories: MemoryCard[]) =>
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ cards: memories, pins }))
  try {
    write(cards.map((card) => card.photoSrc?.startsWith('blob:') ? { ...card, photoSrc: card.thumb } : card))
    return 'saved'
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'QuotaExceededError')) return 'failed'
    try {
      // A quota retry can reduce image detail, but must keep every saved diary entry.
      write(cards.map((card) => ({ ...card, photoSrc: card.thumb })))
      return 'thumbnails'
    } catch {
      return 'failed'
    }
  }
}
```

## FILE: src/components/MemoryPalace.tsx
```
import { useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import { ArrowUpRight, BookOpen, Download, Headphones, Square, Trash2 } from 'lucide-react'
import { ZONES, zoneById, type EchoPin, type MemoryCard, type ZoneId } from '../data/echoes'
import { arrangeJourney, type JourneyPlan } from '../utils/journey'
import { engine } from '../utils/synesthesia'
import { loadMemoryPhoto, type SharedMemory } from '../utils/memory'
import { downloadPostcard, renderPostcard } from '../utils/postcard'
import CampusDiorama, { CAMPUS_ANCHORS } from './CampusDiorama'
import { illustrativeMemories, PalaceStudy, type Study } from './PalaceStudies'

interface Props {
  lang: 'zh' | 'en'
  cards: MemoryCard[]
  pins: EchoPin[]
  selectedZone: ZoneId | null
  onSelectZone: (zone: ZoneId | null) => void
  highlightZone: ZoneId | null
  scroll: MutableRefObject<number>
  studyPreference: MutableRefObject<{ study: Study; examples: boolean }>
  onCapture: () => void
  onOpen: (card: MemoryCard) => void
  onDelete: (id: string) => void
  studyMode: boolean
  shared: SharedMemory
  opening: boolean
  notice: 'photo' | 'storage' | null
}

export default function MemoryPalace({ lang, cards, pins, selectedZone, onSelectZone, highlightZone, scroll, studyPreference, onCapture, onOpen, onDelete, studyMode, shared, opening, notice }: Props) {
  const t = (cn: string, en: string) => lang === 'zh' ? cn : en
  const [study, setStudy] = useState(studyPreference.current.study)
  const [examples, setExamples] = useState(studyPreference.current.examples)
  const [chapter, setChapter] = useState<MemoryCard | null>(null)
  const [listening, setListening] = useState(false)
  const [audioError, setAudioError] = useState(false)
  const [exportError, setExportError] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const playback = useRef(0)
  const legacy = useMemo(() => pins.filter((pin) => pin.user && !cards.some((card) => pin.id === `user-${card.id}` || pin.id === card.id))
    .map((pin): MemoryCard => ({
      ...pin, id: pin.id, vibe: 'focus', note: pin.note, photoSrc: pin.thumb ?? '', thumb: pin.thumb ?? '',
      seed: 1, warmth: 0.5, ambient: 0, legacyPreview: true,
    })), [cards, pins])
  const memories = useMemo(() => (examples ? illustrativeMemories(lang) : [...cards, ...legacy])
    .sort((a, b) => b.createdAt - a.createdAt), [cards, legacy, examples, lang])
  const personalCount = cards.length
  const journey = useMemo(() => arrangeJourney(memories.filter((card) => !card.legacyPreview)), [memories])
  const visible = selectedZone ? memories.filter((card) => card.zone === selectedZone) : memories
  const zones = ZONES.filter((entry) => !examples || memories.some((card) => card.zone === entry.id))
  const [journeyOrder, setJourneyOrder] = useState<MemoryCard[]>([])

  useLayoutEffect(() => {
    if (root.current) root.current.scrollTop = scroll.current
    return () => { playback.current++; engine.stopJourney() }
  }, [scroll])

  const stop = () => {
    playback.current++
    engine.stopJourney()
    setChapter(null)
    setListening(false)
  }

  const play = (plan: JourneyPlan) => {
    const request = ++playback.current
    setAudioError(false)
    setListening(true)
    setChapter(null)
    setJourneyOrder(plan.chapters)
    void engine.playJourney(plan, (index) => {
      if (request === playback.current) setChapter(plan.chapters[index])
    }, () => {
      if (request === playback.current) { setChapter(null); setListening(false) }
    }).catch(() => {
      if (request === playback.current) { setListening(false); setAudioError(true) }
    })
  }

  const select = (zone: ZoneId) => {
    onSelectZone(zone)
    const latest = memories.find((card) => card.zone === zone && !card.legacyPreview)
    if (!latest) { stop(); return }
    const motif = arrangeJourney([latest])
    play({ ...motif, beatsPerChapter: 4, notes: motif.notes.filter((note) => note.beat < 4) })
  }

  const exportMemory = async (card: MemoryCard) => {
    setExportError(false)
    const photo = await loadMemoryPhoto(card)
    if (!photo) { setExportError(true); return }
    try {
      downloadPostcard(renderPostcard(card, photo, lang), `sigs-fieldnote-${card.zone}-${card.createdAt}.png`)
    } catch { setExportError(true) }
  }

  const label = (zone: ZoneId) => t(zoneById(zone).cn, zoneById(zone).en)
  return (
    <div ref={root} onScroll={(event) => { scroll.current = event.currentTarget.scrollTop }} className="scroll-thin h-full overflow-y-auto px-4 pb-12 pt-6 lg:px-10 lg:pt-9">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-cardline pb-5">
        <div>
          <p className="font-mono text-xs tracking-[.16em] text-heritage">{t('以声拾光，以忆筑境。', 'Capture moments in sound. Build a world from memories.')}</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold lg:text-5xl">{t('清深记忆宫殿', 'My Memory Palace')}</h1>
          <p className="mt-2 text-sm text-muted">{t('一本可以听见的校园日记。', 'A campus diary you can hear.')}</p>
        </div>
        <button disabled={!journey.chapters.length} onClick={() => listening ? stop() : play(journey)} className="flex min-h-11 items-center gap-2 rounded-lg bg-heritage px-4 py-2 text-sm font-semibold text-white disabled:opacity-45">
          {listening ? <Square size={15} /> : <Headphones size={16} />}
          {listening ? t('停止播放', 'Stop listening') : t('聆听我的清深', 'Listen to my SIGS')}
        </button>
      </header>

      {shared && <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-cardline bg-white p-4">
        <div>
          <p className="font-serif text-lg font-semibold">{shared === 'invalid' ? t('无法打开此预设链接', 'This preset link could not be opened') : t('分享的预设声景', 'A shared preset soundscape')}</p>
          {shared !== 'invalid' && <p className="text-sm text-muted">{label(shared.zone)} · {t('打开后即可演奏。记忆只在你主动保存时写入。', 'Open to play. It enters your diary only if you save it.')}</p>}
        </div>
        {shared !== 'invalid' && <button disabled={opening} className="rounded-md bg-heritage px-4 py-2 text-white disabled:opacity-50" onClick={() => { stop(); onOpen(shared) }}>{t('打开并演奏', 'Open and play')}</button>}
      </div>}

      {studyMode && <div className="mb-5 flex flex-wrap items-center gap-2">
        {(['diorama', 'atlas', 'landscape'] as const).map((value, index) => (
          <button key={value} aria-pressed={study === value} onClick={() => { studyPreference.current.study = value; setStudy(value) }} className={`min-h-10 rounded-md border px-3 text-sm ${study === value ? 'border-heritage bg-heritage text-white' : 'border-cardline'}`}>
            {t(['A · 校园微缩景', 'B · 校园手绘志', 'C · 照片记忆风景'][index], ['A · Photographic diorama', 'B · Field atlas', 'C · Photo landscape'][index])}
          </button>
        ))}
        <button onClick={() => { stop(); studyPreference.current.examples = !examples; setExamples(!examples); onSelectZone(null) }} className="min-h-10 px-2 text-sm underline">
          {examples ? t('查看我的记忆', 'Use my memories') : t('查看示例', 'Use illustrative memories')}
        </button>
        <p className="w-full text-xs text-muted">{t('概念研究 · 场景并置不代表地理关系', 'Design study · Scenes are arranged as exhibits, not geographic positions.')}</p>
      </div>}
      <p className="mb-4 text-xs text-muted">{examples
        ? t('目前展示的是虚构示例记忆。', 'Showing fictional sample memories.')
        : t(`在此浏览器保存了 ${personalCount} 段记忆。`, `${personalCount} ${personalCount === 1 ? 'memory' : 'memories'} saved in this browser.`)}</p>

      {(listening || audioError) && <div className="mb-5 rounded-lg border border-cardline px-4 py-3">
        <p role="status" className="font-serif text-base">
          {audioError ? t('声音暂时无法播放，请重试。', 'Audio could not start. Try again.')
            : chapter ? label(chapter.zone) : t('正在准备声音…', 'Preparing the sound…')}
        </p>
        {listening && <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted">
          {journeyOrder.map((entry) => <span key={entry.id} className={`rounded-full border border-cardline px-2 py-1 ${chapter?.id === entry.id ? 'bg-heritage text-white' : ''}`}>{label(entry.zone)}</span>)}
        </div>}
      </div>}
      {(notice || exportError || opening) && <p role="status" className="mb-4 text-sm text-heritage">
        {opening ? t('正在打开记忆…', 'Opening memory…') : notice === 'storage' ? t('无法更新本地记忆，请重试。', 'Could not update local memories. Try again.') : t('照片暂不可用，请重试。', 'Photo unavailable. Try again.')}
      </p>}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(290px,1fr)] lg:gap-9">
        <section className="min-w-0">
          {studyMode
            ? <PalaceStudy study={study} cards={memories} selected={selectedZone} playingZone={chapter?.zone ?? null} highlightZone={highlightZone} onSelect={select} lang={lang} />
            : <CampusDiorama cards={memories} selected={selectedZone} playingZone={chapter?.zone ?? null} highlightZone={highlightZone} onSelect={select} lang={lang} />}
          {!studyMode && <h2 className="mb-2 mt-5 font-serif text-lg font-semibold">{t('其他记忆地点', 'Other memory locations')}</h2>}
          <div className={`grid gap-2 ${studyMode ? 'mt-4 grid-cols-2' : 'grid-cols-2 md:grid-cols-3'}`} aria-label={t('校园角落', 'Campus places')}>
            {zones.filter((entry) => studyMode || !CAMPUS_ANCHORS.some(({ zone }) => zone === entry.id)).map((entry) => {
              const locationCards = memories.filter((card) => card.zone === entry.id)
              const chosen = selectedZone === entry.id || chapter?.zone === entry.id
              return <button key={entry.id} onClick={() => select(entry.id)} aria-pressed={selectedZone === entry.id} className={`min-w-0 overflow-hidden rounded-lg border text-left ${chosen ? 'border-heritage' : 'border-cardline'} ${highlightZone === entry.id ? 'new-memory-light' : ''}`}>
                {!studyMode && locationCards[0]?.thumb && <img src={locationCards[0].thumb} alt="" className="h-24 w-full object-cover sm:h-32" />}
                <span className="flex items-center justify-between gap-1.5 px-3 py-3 text-sm">
                  <span className={locationCards.length ? 'font-semibold text-ink' : 'text-muted'}>{t(entry.cn, entry.en)}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${locationCards.length ? 'bg-[#f2dfcb] text-[#614034]' : 'text-muted'}`} aria-label={t(`${locationCards.length} 段记忆`, `${locationCards.length} memories`)}>{locationCards.length}</span>
                </span>
              </button>
            })}
          </div>
        </section>

        <section className="min-w-0 border-cardline lg:border-l lg:pl-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-2xl font-semibold">{selectedZone ? label(selectedZone) : t('所有记忆', 'All memories')}</h2>
            {selectedZone && <button onClick={() => { stop(); onSelectZone(null) }} className="text-sm text-heritage underline">{t('查看全部', 'View all')}</button>}
          </div>
          {!visible.length ? <div className="rounded-lg border border-dashed border-cardline px-4 py-6 text-sm text-muted">
            <BookOpen size={19} />
            <p className="my-3">{t('这里还没有记忆。为校园的一刻留下声音。', 'No memories here yet. Give a campus moment a sound of its own.')}</p>
            <button onClick={onCapture} className="font-semibold text-heritage">{t('捕捉一刻', 'Capture a moment')}</button>
          </div> : visible.map((card) => (
            <article key={card.id} className="mb-3 grid grid-cols-[82px_1fr] overflow-hidden rounded-lg border border-cardline bg-[#fffdfa] sm:grid-cols-[104px_1fr]">
              {card.thumb ? <img src={card.thumb} alt="" className="h-full min-h-28 w-full object-cover" /> : <div className="bg-cardline" />}
              <div className="min-w-0 p-3">
                <p className="text-xs text-muted">{label(card.zone)} · {new Date(card.createdAt).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-GB')}</p>
                <p className="mt-1 break-words font-serif text-base">{card.note || t('清深的一刻', 'A moment at SIGS')}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                  <button disabled={opening} onClick={() => { stop(); onOpen(card) }} className="flex min-h-8 items-center gap-1 font-semibold text-heritage disabled:opacity-50"><ArrowUpRight size={14} />{card.legacyPreview ? t('打开旧回声', 'Open legacy echo') : t('打开并演奏', 'Open and play')}</button>
                  {(card.thumb || card.photoSrc) && <button onClick={() => void exportMemory(card)} className="flex min-h-8 items-center gap-1 text-muted"><Download size={13} />PNG</button>}
                  {!examples && <button aria-label={t('删除记忆', 'Delete memory')} onClick={() => {
                    if (window.confirm(t('删除这段记忆？', 'Delete this memory?'))) { stop(); onDelete(card.id) }
                  }} className="min-h-8 px-1 text-muted"><Trash2 size={14} /></button>}
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  )
}
```

## FILE: src/components/PalaceStudies.tsx
```
import { PRESETS } from '../utils/presets'
import { zoneById, type MemoryCard, type ZoneId } from '../data/echoes'
import './palace.css'

export type Study = 'diorama' | 'atlas' | 'landscape'

const reflections = [
  ['第一次沿着河走，才发现清深的早晨这么安静。', 'On my first walk by the river, I noticed how quiet a SIGS morning could be.'],
  ['楼里的灯还亮着。这一次，我知道该从哪里开始。', 'A window was still lit. This time, I knew where to begin.'],
  ['又回到河边。熟悉的路，已经有了新的意义。', 'Back by the river, the familiar path felt different.'],
  ['荔枝树的影子落在小路上。我终于有时间慢慢走。', 'Lychee shadows fell across the path. At last, I had time to walk slowly.'],
]

export function illustrativeMemories(lang: 'zh' | 'en'): MemoryCard[] {
  return [0, 1, 0, 2].map((presetIndex, index) => {
    const preset = PRESETS[presetIndex]
    return {
      id: `study-${index}`, zone: preset.zone, photoSrc: preset.src, thumb: preset.src,
      createdAt: [1694174400000, 1727784000000, 1741435200000, 1795953600000][index],
      major: (['ai', 'design', 'marine', 'habitat'] as const)[index],
      vibe: (['focus', 'spark', 'homesick', 'chill'] as const)[index],
      note: reflections[index][lang === 'zh' ? 0 : 1], hometown: '',
      palette: [['#bc8868', '#d2ad7d', '#6f8480'], ['#3e516c', '#c39f78', '#78647f'], ['#bc8868', '#d2ad7d', '#6f8480'], ['#70804e', '#b7a76e', '#984d48']][index],
      scaleName: ['Dmaj9', 'Cmaj9', 'Fmaj7', 'G6'][index], bpm: [71, 80, 68, 75][index],
      seed: 12 + index, warmth: 0.5, ambient: 0, ambientRecorded: false,
    }
  })
}

export function PalaceStudy({ study, cards, selected, playingZone, highlightZone, onSelect, lang }: {
  study: Study; cards: MemoryCard[]; selected: ZoneId | null; playingZone: ZoneId | null; highlightZone: ZoneId | null
  onSelect: (zone: ZoneId) => void; lang: 'zh' | 'en'
}) {
  return (
    <section className={`palace-study palace-study--${study}`} aria-label={lang === 'zh' ? '记忆空间研究' : 'Memory world study'}>
      {study === 'diorama' && <div className="diorama-table" aria-hidden="true" />}
      {PRESETS.map((preset) => {
        const entries = cards.filter((item) => item.zone === preset.zone)
        const zone = zoneById(preset.zone)
        const label = lang === 'zh' ? zone.cn : zone.en
        const active = playingZone === zone.id
        return (
          <button
            key={preset.id}
            onClick={() => onSelect(zone.id)}
            aria-pressed={selected === zone.id}
            aria-label={lang === 'zh' ? `${label}，${entries.length} 段记忆` : `${label}, ${entries.length} ${entries.length === 1 ? 'memory' : 'memories'}`}
            data-lit={entries.length > 0}
            data-sounding={active}
            className={`palace-place palace-place--${preset.id} ${highlightZone === zone.id ? 'new-memory-light' : ''}`}
          >
            <span className="place-image">
              {study === 'diorama' ? <Miniature landmark={preset.id} lit={entries.length > 0} /> : <img src={entries[0]?.thumb || preset.src} alt="" />}
            </span>
            <span className="place-caption">
              {study === 'atlas' && entries[0] && <time className="place-index">{new Date(entries[0].createdAt).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-GB', { month: 'short', year: 'numeric' })}</time>}
              <strong>{label}</strong>
              {study === 'landscape' && selected === zone.id && entries[0]?.note && <em className="place-reflection">{entries[0].note}</em>}
              <small>{lang === 'zh' ? `${entries.length} 段记忆` : `${entries.length} ${entries.length === 1 ? 'memory' : 'memories'}`}</small>
            </span>
          </button>
        )
      })}
    </section>
  )
}

/** Independent exhibit pieces drawn from the bundled photographs. */
function Miniature({ landmark, lit }: { landmark: string; lit: boolean }) {
  const light = lit ? '#ffd99b' : '#77717b'
  return (
    <svg viewBox="0 0 260 154" className="miniature" aria-hidden="true">
      <path d="M14 114 105 82 247 110 161 145Z" fill="#7e6369" />
      <path d="M14 114 161 145V152L14 122Z" fill="#473642" />
      <path d="M161 145 247 110V119L161 152Z" fill="#5d4650" />
      {landmark === 'info' ? <>
        <path d="M57 53 154 16 216 52 116 87Z" fill="#46506c" stroke="#9b9ab0" />
        <path d="M57 53 116 87V131L57 97Z" fill="#233245" />
        <path d="M116 87 216 52V100L116 131Z" fill="#303d55" />
        {[0, 1, 2, 3].map((row) => <g key={row}>
          {[0, 1, 2, 3, 4, 5, 6].map((col) => <path key={col} transform={`translate(${122 + col * 13},${90 + row * 10 - col * 4.5})`} d="M0 0 10 -3 10 4 0 7Z" fill={lit && (row + col) % 5 === 2 ? light : '#61718a'} />)}
          {[0, 1, 2, 3].map((col) => <path key={col} transform={`translate(${62 + col * 13},${59 + row * 10 + col * 7.1})`} d="M0 0 10 5.5 10 12.5 0 7Z" fill={lit && row === 1 && col === 2 ? light : '#546980'} />)}
        </g>)}
      </> : landmark === 'dasha' ? <>
        <path d="M24 112C61 71 105 77 140 98s78-14 96 12l-76 31Z" fill={lit ? '#aa977c' : '#706575'} />
        <path d="M32 112c27-20 63-19 98-3s61-13 98 1l-69 29Z" fill={lit ? '#e0b17f' : '#7d7887'} />
        <path d="m74 114 47 10m-19-13 72 17m-24-12 42 3" stroke={light} opacity=".75" />
        {[38, 62, 151, 180, 210].map((x, i) => <g key={x} transform={`translate(${x} ${94 - (i % 3) * 8})`}>
          <path d="m0 3 2-30m0 5q-12-15-20-1m20-3q-9-17-11-10m12 9q12-14 18-6m-17 9q15-5 20 3" fill="none" stroke={lit ? '#555848' : '#585361'} strokeWidth="2" />
        </g>)}
        <path d="M113 116c4-4 8-2 14 0l3-10q1-5 6-3l2 2-5 1-2 13q-13 6-18-3Z" fill="#292531" />
      </> : landmark === 'lychee' ? <>
        <path d="M30 111 106 84 231 109 160 142Z" fill={lit ? '#69714f' : '#66606b'} />
        <path d="M97 90q-4 17 85 24l-35 22q-63-18-68-38Z" fill={lit ? '#c3a482' : '#87818b'} />
        {[[51, 100, 26], [79, 86, 22], [119, 82, 26], [165, 91, 32], [201, 107, 25]].map(([x, y, radius], i) =>
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d="M-1 3 0-24" stroke="#423844" strokeWidth="4" />
            <circle r={radius} cy={-25 - i % 2 * 8} fill={lit ? ['#596649', '#7b8155', '#525d45'][i % 3] : '#6f6975'} />
            <path d="M-12-24q10-19 26-12" fill="none" stroke={lit ? '#a2a476' : '#827886'} strokeWidth="3" />
            {lit && <path d="M7-22h.1m8-5h.1m-26 8h.1" stroke="#d48773" strokeWidth="4" strokeLinecap="round" />}
          </g>)}
      </> : <>
        <path d="M39 105 124 77 223 99 141 130Z" fill={lit ? '#c49b91' : '#76717e'} />
        <path d="M39 105 141 130V141L39 116Z" fill="#785b69" />
        <path d="M141 130 223 99V111L141 141Z" fill="#985f62" />
        <path d="M41 105V87l100 25v18m0-18 80-31v18" fill="none" stroke={light} strokeWidth="3" />
        <path d="M69 101V84l31 8v17m64 16v-17m31 5V96" fill="none" stroke={light} strokeWidth="2" />
        <path d="M105 91V58m42 41V68m-42-10 42 10" stroke="#a68d9c" strokeWidth="2" />
        <path d="m114 60 17 4v20l-17-4Z" fill="#ddd1c0" />
      </>}
    </svg>
  )
}
```

## FILE: src/components/CampusDiorama.tsx
```
import type { CSSProperties } from 'react'
import { zoneById, type MemoryCard, type ZoneId } from '../data/echoes'
import './campus-diorama.css'

export const CAMPUS_ANCHORS = [
  { zone: 'sports', x: 19, y: 61 },
  { zone: 'info', x: 37, y: 40 },
  { zone: 'dasha', x: 53, y: 87 },
] as const

interface CampusDioramaProps {
  cards: MemoryCard[]
  selected: ZoneId | null
  playingZone: ZoneId | null
  highlightZone: ZoneId | null
  onSelect: (zone: ZoneId) => void
  lang: 'zh' | 'en'
}

export default function CampusDiorama({ cards, selected, playingZone, highlightZone, onSelect, lang }: CampusDioramaProps) {
  const hasMemory = (zone: ZoneId) => cards.some((card) => card.zone === zone)
  return (
    <figure className="campus-diorama">
      <div className="campus-tableau">
        <svg viewBox="0 0 840 550" aria-hidden="true">
          <defs>
            <linearGradient id="campus-night" x2="0" y2="1" gradientUnits="objectBoundingBox">
              <stop stopColor="#382c46" /><stop offset="1" stopColor="#211b30" />
            </linearGradient>
            <linearGradient id="campus-water" x1="0" x2="1" y1="0" y2="1" gradientUnits="objectBoundingBox">
              <stop stopColor="#426778" /><stop offset="1" stopColor="#30445e" />
            </linearGradient>
            <linearGradient id="campus-bank" x2="0" y2="1" gradientUnits="objectBoundingBox">
              <stop stopColor="#858475" /><stop offset="1" stopColor="#575d58" />
            </linearGradient>
            <pattern id="campus-glass" width="17" height="15" patternUnits="userSpaceOnUse">
              <rect x="2" y="2" width="12" height="10" fill="#67768f" />
            </pattern>
          </defs>
          <rect width="840" height="550" fill="url(#campus-night)" />
          {/* The plan establishes adjacency. The illustration compresses distances and simplifies footprints. */}
          <path d="M41 355 95 130Q335 84 496 126Q684 159 795 232L777 368Q687 399 638 469L83 482Z" fill="#1e1a2a" />
          <path d="M41 340 95 115Q335 69 496 111Q684 144 795 217L777 353Q687 384 638 454L83 467Z" fill="url(#campus-bank)" />
          <path d="M98 127Q318 87 486 121Q626 143 772 221" fill="none" stroke="#b7a78f" strokeWidth="12" />
          <path d="M98 127Q318 87 486 121Q626 143 772 221" fill="none" stroke="#777371" strokeWidth="1" strokeDasharray="8 9" />
          <path d="M86 420Q352 411 558 426Q652 430 709 379Q753 343 781 337L774 402Q723 417 675 475Q643 512 563 515L94 516Z" fill="url(#campus-water)" />
          <path d="M86 420Q352 411 558 426Q652 430 709 379Q753 343 781 337" fill="none" stroke="#abb59d" strokeWidth="5" />
          <path d="M113 451Q280 437 405 450T594 455M128 481Q240 471 320 477M481 491q98 7 143-18m65-23 45-33" fill="none" stroke={hasMemory('dasha') ? '#edc790' : '#7f9da6'} opacity=".67" strokeWidth="2" strokeLinecap="round" />
          <path d="M638 357 689 369 661 431 624 446Z" fill="#d1bdab" />
          <path d="m642 363 29 8-25 55-16 6" fill="none" stroke="#8b7b81" strokeWidth="3" />
          <path d="M379 282Q429 251 470 269Q508 287 531 272" fill="none" stroke="#839ea1" strokeWidth="14" strokeLinecap="round" />
          <path d="M201 198 229 384 419 396M403 153 553 247 573 374" fill="none" stroke="#b7ab97" strokeWidth="7" opacity=".75" />
          {/* Unlabelled context around the three verified diary anchors. */}
          {[[381,174],[431,177],[472,198],[525,226],[585,252],[448,330],[487,353]].map(([x,y]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <path d="m0 0 37-12 30 17-37 14z" fill="#c2b7a8" />
              <path d="m0 0 30 19v13L0 13z" fill="#827f84" />
              <path d="m30 19 37-14v13L30 32z" fill="#9e9691" />
            </g>
          ))}
          {[[244,294],[264,320],[383,336],[353,314],[575,324],[605,336],[698,307],[680,280],[656,237],[545,347],[100,264],[104,384],[299,386]].map(([x,y], i) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <path d="M0 2v10" stroke="#4e4d4c" strokeWidth="3" />
              <ellipse cy="-6" rx={10+i%3} ry={14+i%4} fill={i%2 ? '#586c5f' : '#657760'} />
              <path d="M-5-6q0-7 6-10" fill="none" stroke="#8e9b78" strokeWidth="2" />
            </g>
          ))}
          <g transform="translate(152 328) rotate(10)">
            <rect x="-49" y="-76" width="98" height="151" rx="43" fill={hasMemory('sports') ? '#bd7861' : '#8d6d69'} />
            <rect x="-34" y="-59" width="68" height="117" rx="27" fill={hasMemory('sports') ? '#7f976c' : '#606f64'} />
            <rect x="-43" y="-70" width="86" height="139" rx="38" fill="none" stroke="#dbb59b" opacity=".75" strokeWidth="1.6" />
            <rect x="-38" y="-65" width="76" height="129" rx="32" fill="none" stroke="#dbb59b" opacity=".75" />
            <path d="M-21-40h42v80h-42zM-21 0h42" fill="none" stroke="#c6c9ac" />
            <circle r="8" fill="none" stroke="#c6c9ac" />
          </g>
          <g transform="translate(249 156)">
            <path d="m0 23 84-26 50 30-86 29z" fill="#b5b7c1" />
            <path d="M0 23 48 56v82L0 106z" fill="#515469" />
            <path d="m48 56 86-29v83l-86 28z" fill="#3c435b" />
            <path d="m48 56 86-29v83l-86 28z" fill="url(#campus-glass)" opacity=".67" />
            <path d="m0 42 48 32m-48-14 48 32m-48-14 48 32m-48-14 48 32" fill="none" stroke="#8691a3" strokeWidth="2" />
            <path d="m81 78 13-4v13l-13 4z" fill={hasMemory('info') ? '#ffd397' : '#8290a3'} />
          </g>
        </svg>
        {CAMPUS_ANCHORS.map(({ zone, x, y }) => {
          const place = zoneById(zone)
          const count = cards.filter((card) => card.zone === zone).length
          const label = lang === 'zh' ? place.cn : place.en
          return (
            <button key={zone} onClick={() => onSelect(zone)} aria-pressed={selected === zone}
              aria-label={lang === 'zh' ? `${label}，${count} 段记忆` : `${label}, ${count} ${count === 1 ? 'memory' : 'memories'}`}
              data-lit={count > 0} data-sounding={playingZone === zone}
              className={`campus-anchor ${highlightZone === zone ? 'new-memory-light' : ''}`}
              style={{ '--anchor-x': `${x}%`, '--anchor-y': `${y}%` } as CSSProperties}>
              <span>{label}</span><span className="campus-count">{count}</span>
            </button>
          )
        })}
      </div>
      <figcaption>
        {lang === 'zh' ? '依据清华园区平面图绘制的校园缩景，非导航地图。' : 'Illustrated campus model based on the official plan. For exploring memories.'}{' '}
        <a href="https://cview.sigs.tsinghua.edu.cn/zh-CN/panorama/KH6YN846B3/plan" target="_blank" rel="noreferrer">
          {lang === 'zh' ? '官方平面图' : 'Official plan'}
        </a>
      </figcaption>
    </figure>
  )
}
```

## FILE: src/components/campus-diorama.css
```
.campus-diorama { margin:0; }
.campus-tableau { position:relative; isolation:isolate; aspect-ratio:840/550; border-radius:.5rem; overflow:hidden; background:#211b30; }
.campus-tableau svg { display:block; width:100%; height:100%; }
.campus-anchor {
  position:absolute; left:var(--anchor-x); top:var(--anchor-y); translate:-50% -50%;
  display:flex; align-items:center; gap:.35rem; min-height:44px; padding:.3rem .65rem;
  color:#ffefd8; background:#262235; border:1px solid #97859f; border-radius:2rem;
  font-size:clamp(.67rem,1.5vw,.91rem); font-weight:600; white-space:nowrap;
}
.campus-anchor[data-lit="true"] { color:#40283b; background:#f1d6ad; border-color:#fbe2b6; box-shadow:0 0 18px #f5ba6d84; }
.campus-anchor[aria-pressed="true"], .campus-anchor[data-sounding="true"] { outline:2px solid #fff1d7; outline-offset:3px; }
.campus-anchor:focus-visible { outline:3px solid #fff1d7; outline-offset:4px; }
.campus-count { border-inline-start:1px solid currentColor; padding-inline-start:.35rem; font-variant-numeric:tabular-nums; }
.campus-diorama figcaption { margin:.55rem 0 0; color:#695f59; font-size:.75rem; }
.campus-diorama figcaption a { text-decoration:underline; text-underline-offset:.18em; color:#60246c; }
@media(max-width:420px) {
  .campus-anchor { padding-inline:.4rem; gap:.25rem; }
  .campus-anchor:first-of-type { left:17%; }
  .campus-anchor:nth-of-type(2) { left:42%; top:33%; }
}
```

## FILE: src/components/palace.css
```
.palace-study { isolation:isolate; position:relative; display:grid; gap:1rem; }
.palace-place { position:relative; text-align:left; min-width:0; transition:filter .3s, transform .3s; }
.palace-place:focus-visible { outline:3px solid #ad6945; outline-offset:4px; }
.place-image { display:block; position:relative; overflow:hidden; }
.place-image img { width:100%; height:100%; object-fit:cover; display:block; }
.place-caption { display:grid; gap:.15rem; }
.place-caption strong { font-family:var(--font-serif); font-size:clamp(1rem,2vw,1.35rem); line-height:1.2; }
.place-caption small { font-size:.73rem; }
.palace-place[data-lit="false"] .place-image img { filter:grayscale(1) brightness(.73); }
.palace-place[data-sounding="true"] .place-image { outline:3px solid #e7b87b; outline-offset:3px; }
.palace-place[aria-pressed="true"] .place-caption strong { text-decoration:underline; text-underline-offset:.28em; }

.palace-study--diorama {
  grid-template-columns:1.05fr .95fr; grid-template-rows:1fr 1fr; min-height:500px;
  gap:1.55rem 2rem; align-items:center; padding:2rem 2.1rem 2.3rem;
  background:radial-gradient(ellipse at 28% 18%,#44394a,#201c29 75%);
  color:#fbefe0; overflow:hidden; border-radius:.35rem;
}
.diorama-table {
  position:absolute; inset:12% 5% 11%; transform:rotate(-8deg) skewX(-10deg) scale(.84);
  background:repeating-linear-gradient(115deg,#65556c33 0 1px,transparent 1px 20px),linear-gradient(138deg,#58475a,#30283a);
  border:1px solid #8b7184; box-shadow:10px 17px #231c29,12px 23px 30px #130e19; z-index:-1;
}
.palace-study--diorama .palace-place { padding:0 .35rem .4rem; }
.palace-study--diorama .place-image { height:clamp(100px,15vw,185px); border:4px solid #e6c4a2; border-right-color:#ad7965; border-bottom-width:11px; border-bottom-color:#976450; box-shadow:8px 12px 0 #2a202d,11px 16px 18px #1c1723; transform:skewY(-7deg); }
.palace-study--diorama .place-image img { transform:scale(1.1) skewY(7deg); }
.palace-study--diorama .place-caption { position:relative; margin:1.4rem 0 .35rem; }
.palace-study--diorama .palace-place--dasha { transform:translateY(17px); }
.palace-study--diorama .palace-place--dasha .place-image { border-radius:44% 32% 30% 24%; height:clamp(94px,12vw,152px); }
.palace-study--diorama .palace-place--dasha img { object-position:50% 79%; }
.palace-study--diorama .palace-place--lychee .place-image { border-radius:34% 46% 11% 19%; }
.palace-study--diorama .palace-place--info .place-image { clip-path:polygon(0 12%, 62% 0, 100% 24%, 100% 100%, 0 100%); }
.palace-study--diorama .palace-place--info img { object-position:50% 56%; }
.palace-study--diorama .palace-place[data-lit="true"] .place-image { background:#eebf8b; filter:drop-shadow(0 0 12px #e7b28165); }

.palace-study--atlas { grid-template-columns:1fr 1fr; gap:1.6rem; padding:2rem; background:#efe5d4; border:1px solid #dacbb4; box-shadow:inset 0 0 55px #d4bd9d45; }
.palace-study--atlas::after { content:""; position:absolute; left:50%; top:0; bottom:0; width:1px; background:#d0bea4; z-index:-1; }
.palace-study--atlas .palace-place { border-bottom:1px solid #cbb89e; padding-bottom:.5rem; }
.palace-study--atlas .place-image { height:clamp(110px,16vw,215px); border:5px solid #fbf4e6; box-shadow:1px 3px 7px #6b4b2926; }
.palace-study--atlas .palace-place:nth-child(2n) .place-image { transform:rotate(1.2deg); }
.palace-study--atlas .palace-place:nth-child(2n+1) .place-image { transform:rotate(-1.2deg); }
.palace-study--atlas .place-caption { margin-top:.9rem; color:#3f2d31; }
.place-index { font-size:.69rem; color:#86664e; font-family:monospace; }

.palace-study--landscape { grid-template-columns:1fr 1fr; gap:4px; background:#211d2b; border-radius:.35rem; overflow:hidden; }
.palace-study--landscape .palace-place { height:clamp(170px,22vw,320px); color:#fff6e9; overflow:hidden; }
.palace-study--landscape .place-image { position:absolute; inset:0; }
.palace-study--landscape .place-image::after { content:""; position:absolute; inset:0; background:linear-gradient(0deg,#201620eb,transparent 57%); }
.palace-study--landscape .palace-place--dasha img { object-position:50% 68%; }
.palace-study--landscape .place-caption { position:absolute; bottom:0; left:0; padding:.95rem; }
.palace-study--landscape .palace-place[data-sounding="true"] { box-shadow:inset 0 0 0 3px #e7b87b; outline-offset:-4px; }
.palace-study--landscape .palace-place[data-sounding="true"] .place-image { inset:3px; outline:none; }
.new-memory-light { animation:memory-light 1.5s ease-out; }
@keyframes memory-light { from { box-shadow:0 0 0 4px #e3925780,0 0 40px #e6a556a0; } to { box-shadow:0 0 0 0 #e3925700; } }
@media(max-width:600px) {
 .palace-study--diorama { min-height:340px; padding:1.25rem .9rem; gap:1rem .9rem; }
 .palace-study--atlas { padding:.9rem; gap:1rem; }
 .palace-study--landscape .place-caption { padding:.65rem; }
}
@media(prefers-reduced-motion:reduce) { .palace-place,.new-memory-light { transition:none; animation:none; } }
.palace-study--diorama .place-image,
.palace-study--diorama .palace-place--dasha .place-image,
.palace-study--diorama .palace-place--info .place-image,
.palace-study--diorama .palace-place--lychee .place-image {
  display:grid; place-items:center; height:auto; overflow:visible; background:none; border:0; border-radius:0;
  box-shadow:none; transform:none; clip-path:none;
}
.miniature { width:100%; max-height:185px; overflow:visible; filter:drop-shadow(9px 12px 7px #120d1880); }
.palace-study--diorama .palace-place[data-lit="true"] .place-image { background:none; filter:drop-shadow(0 0 14px #e7b28145); }
.palace-study--diorama .place-caption { margin-top:.85rem; text-align:center; }
.palace-study--landscape { grid-template-columns:1.45fr 1fr; }
.palace-study--landscape .palace-place:first-child { grid-row:span 3; height:100%; min-height:390px; }
.palace-study--landscape .palace-place:not(:first-child) { height:clamp(118px,12vw,161px); }
@media(max-width:600px) {
  .palace-study--landscape { grid-template-columns:1fr 1fr; }
  .palace-study--landscape .palace-place:first-child { grid-row:auto; grid-column:span 2; min-height:235px; }
  .palace-study--landscape .palace-place:last-child { grid-column:span 2; }
}
.place-reflection { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; max-width:28ch; margin:.15rem 0; font:italic .83rem/1.35 var(--font-serif); }
```

## FILE: src/components/LivingPostcardCanvas.tsx
```
import { useEffect, useRef } from 'react'
import type { ParticleStyle } from '../data/echoes'
import type { ColorMusic } from '../utils/synesthesia'

interface AtmosState {
  mist: boolean
  golden: boolean
  rain: boolean
}

interface CanvasProps {
  img: HTMLImageElement | null
  major: ParticleStyle
  music: ColorMusic
  colors: string[]
  atmos: AtmosState
  onPluck: (degree: number, velocity: number) => void
}

type Particle =
  | { kind: 'node'; x: number; y: number; vx: number; vy: number; life: number; color: string }
  | { kind: 'ripple'; x: number; y: number; r: number; life: number; color: string }
  | { kind: 'shard'; x: number; y: number; vx: number; vy: number; rot: number; vr: number; size: number; life: number; color: string }
  | { kind: 'mote'; x: number; y: number; vy: number; sway: number; phase: number; size: number; life: number; color: string }
  | { kind: 'spore'; x: number; y: number; vy: number; sway: number; phase: number; size: number; life: number; color: string }
  | { kind: 'cell'; x: number; y: number; vx: number; vy: number; r: number; life: number; color: string; split: boolean }
  | { kind: 'frame'; x: number; y: number; vy: number; w: number; h: number; life: number; color: string }

interface TrailPoint {
  x: number
  y: number
  age: number
}

const MAX_PARTICLES = 220

export default function LivingPostcardCanvas({ img, major, music, colors, atmos, onPluck }: CanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef({
    img,
    major,
    colors,
    atmos,
    onPluck,
    particles: [] as Particle[],
    trail: [] as TrailPoint[],
    lastPluck: { x: 0, y: 0, t: 0 },
    pointer: { x: 0, y: 0 },
  })
  const grainRef = useRef<HTMLCanvasElement | null>(null)

  // keep refs fresh without restarting the rAF loop
  stateRef.current.img = img
  stateRef.current.major = major
  stateRef.current.colors = colors
  stateRef.current.atmos = atmos
  stateRef.current.onPluck = onPluck

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    let raf = 0

    // one-time film grain pattern
    const grain = document.createElement('canvas')
    grain.width = 128
    grain.height = 128
    const gctx = grain.getContext('2d')!
    const gd = gctx.createImageData(128, 128)
    for (let i = 0; i < gd.data.length; i += 4) {
      const v = Math.random() * 255
      gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = v
      gd.data[i + 3] = 26
    }
    gctx.putImageData(gd, 0, 0)
    grainRef.current = grain

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const spawnAt = (x: number, y: number, vel: number) => {
      const st = stateRef.current
      const color = st.colors[Math.floor(Math.random() * st.colors.length)] ?? '#E05A2B'
      const accent = '#E05A2B'
      switch (st.major) {
        case 'ai': {
          for (let i = 0; i < 2; i++) {
            st.particles.push({
              kind: 'node',
              x: x + (Math.random() - 0.5) * 30,
              y: y + (Math.random() - 0.5) * 30,
              vx: (Math.random() - 0.5) * 0.4,
              vy: (Math.random() - 0.5) * 0.4,
              life: 1,
              color: i === 0 ? accent : color,
            })
          }
          break
        }
        case 'marine': {
          st.particles.push({ kind: 'ripple', x, y, r: 4, life: 1, color })
          if (st.particles.filter((p) => p.kind === 'ripple').length < 4) {
            st.particles.push({ kind: 'ripple', x, y, r: 12, life: 0.7, color })
          }
          break
        }
        case 'design': {
          st.trail.push({ x, y, age: 1 })
          break
        }
        case 'materials': {
          for (let i = 0; i < 2; i++) {
            st.particles.push({
              kind: 'shard',
              x,
              y,
              vx: (Math.random() - 0.5) * 2.4 * vel,
              vy: (Math.random() - 0.5) * 2.4 * vel - 0.6,
              rot: Math.random() * Math.PI,
              vr: (Math.random() - 0.5) * 0.16,
              size: 5 + Math.random() * 9,
              life: 1,
              color: i === 0 ? color : accent,
            })
          }
          break
        }
        case 'global': {
          st.particles.push({
            kind: 'mote',
            x: x + (Math.random() - 0.5) * 24,
            y,
            vy: -(0.35 + Math.random() * 0.6),
            sway: 14 + Math.random() * 20,
            phase: Math.random() * Math.PI * 2,
            size: 2.5 + Math.random() * 4,
            life: 1,
            color,
          })
          break
        }
        case 'env': {
          // moss-green spores: mote-like but slower, drifting on a green palette
          const greens = ['#7A9B6E', '#5E7F55', '#A4C08F', '#93B884']
          st.particles.push({
            kind: 'spore',
            x: x + (Math.random() - 0.5) * 28,
            y: y + (Math.random() - 0.5) * 14,
            vy: -(0.14 + Math.random() * 0.3),
            sway: 10 + Math.random() * 16,
            phase: Math.random() * Math.PI * 2,
            size: 2 + Math.random() * 3.5,
            life: 1,
            color: greens[Math.floor(Math.random() * greens.length)],
          })
          break
        }
        case 'bio': {
          // soft pulsing cell orbs that split into two smaller orbs at mid-life
          st.particles.push({
            kind: 'cell',
            x: x + (Math.random() - 0.5) * 16,
            y: y + (Math.random() - 0.5) * 16,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            r: 7 + Math.random() * 7,
            life: 1,
            color,
            split: false,
          })
          break
        }
        case 'habitat': {
          // thin wireframe rectangles rising like building outlines
          st.particles.push({
            kind: 'frame',
            x: x + (Math.random() - 0.5) * 22,
            y,
            vy: -(0.5 + Math.random() * 0.7),
            w: 9 + Math.random() * 18,
            h: 13 + Math.random() * 24,
            life: 1,
            color: Math.random() < 0.3 ? accent : color,
          })
          break
        }
      }
      if (st.particles.length > MAX_PARTICLES) st.particles.splice(0, st.particles.length - MAX_PARTICLES)
    }

    const render = () => {
      const st = stateRef.current
      const t = performance.now() / 1000
      const w = canvas.width
      const h = canvas.height

      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#1A1917'
      ctx.fillRect(0, 0, w, h)

      // photo cover
      const im = st.img
      if (im && im.complete && im.naturalWidth > 0) {
        const s = Math.max(w / im.naturalWidth, h / im.naturalHeight)
        ctx.drawImage(im, (w - im.naturalWidth * s) / 2, (h - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s)
      }

      // ------ major-specific physics ------
      const alive: Particle[] = []
      if (st.major === 'ai') {
        // draw lattice connections first
        const nodes = st.particles.filter((p) => p.kind === 'node')
        ctx.lineWidth = 1
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i] as Extract<Particle, { kind: 'node' }>
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j] as Extract<Particle, { kind: 'node' }>
            const dx = a.x - b.x
            const dy = a.y - b.y
            const d = Math.sqrt(dx * dx + dy * dy)
            if (d < 120 * (w / 440)) {
              ctx.strokeStyle = hexA('#4A90D9', 0.35 * Math.min(a.life, b.life))
              ctx.beginPath()
              ctx.moveTo(a.x, a.y)
              ctx.lineTo(b.x, b.y)
              ctx.stroke()
            }
          }
        }
      }
      for (const p of st.particles) {
        p.life -= p.kind === 'ripple' ? 0.012 : p.kind === 'spore' ? 0.005 : 0.008
        if (p.life <= 0) continue
        switch (p.kind) {
          case 'node': {
            p.x += p.vx
            p.y += p.vy
            const s = 3.4 * (w / 440)
            ctx.fillStyle = hexA(p.color, p.life)
            ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s)
            ctx.strokeStyle = hexA(p.color, p.life * 0.5)
            ctx.strokeRect(p.x - s, p.y - s, s * 2, s * 2)
            alive.push(p)
            break
          }
          case 'ripple': {
            p.r += 1.6
            ctx.lineWidth = 2
            for (let k = 0; k < 3; k++) {
              const rr = p.r + k * 10 * (w / 440)
              ctx.strokeStyle = hexA(p.color, (p.life * (0.5 - k * 0.13)).toFixed(3))
              ctx.beginPath()
              ctx.ellipse(p.x, p.y, rr, rr * 0.62, 0, 0, Math.PI * 2)
              ctx.stroke()
            }
            alive.push(p)
            break
          }
          case 'shard': {
            p.x += p.vx
            p.y += p.vy
            p.vy += 0.05
            p.rot += p.vr
            ctx.save()
            ctx.translate(p.x, p.y)
            ctx.rotate(p.rot)
            ctx.strokeStyle = hexA(p.color, p.life * 0.9)
            ctx.lineWidth = 1.4
            ctx.beginPath()
            ctx.moveTo(0, -p.size)
            ctx.lineTo(p.size * 0.7, p.size * 0.5)
            ctx.lineTo(-p.size * 0.7, p.size * 0.5)
            ctx.closePath()
            ctx.stroke()
            ctx.fillStyle = hexA(p.color, p.life * 0.2)
            ctx.fill()
            ctx.restore()
            alive.push(p)
            break
          }
          case 'mote': {
            p.y += p.vy
            const mx = p.x + Math.sin(t * 1.2 + p.phase) * p.sway
            const glow = ctx.createRadialGradient(mx, p.y, 0, mx, p.y, p.size * 4)
            glow.addColorStop(0, hexA(p.color, p.life * 0.8))
            glow.addColorStop(1, hexA(p.color, 0))
            ctx.fillStyle = glow
            ctx.beginPath()
            ctx.arc(mx, p.y, p.size * 4, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = hexA('#FFE9C4', p.life)
            ctx.beginPath()
            ctx.arc(mx, p.y, p.size * 0.7, 0, Math.PI * 2)
            ctx.fill()
            alive.push(p)
            break
          }
          case 'spore': {
            p.y += p.vy
            const sx = p.x + Math.sin(t * 0.8 + p.phase) * p.sway
            const sglow = ctx.createRadialGradient(sx, p.y, 0, sx, p.y, p.size * 3)
            sglow.addColorStop(0, hexA(p.color, p.life * 0.7))
            sglow.addColorStop(1, hexA(p.color, 0))
            ctx.fillStyle = sglow
            ctx.beginPath()
            ctx.arc(sx, p.y, p.size * 3, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = hexA(p.color, p.life * 0.9)
            ctx.beginPath()
            ctx.arc(sx, p.y, p.size * 0.8, 0, Math.PI * 2)
            ctx.fill()
            alive.push(p)
            break
          }
          case 'cell': {
            // pulse, drift, then split into two smaller orbs at mid-life
            p.x += p.vx
            p.y += p.vy
            if (!p.split && p.life < 0.5) {
              p.split = true
              for (const dv of [-1, 1]) {
                alive.push({
                  kind: 'cell',
                  x: p.x + dv * p.r * 0.7,
                  y: p.y,
                  vx: p.vx + dv * 0.35,
                  vy: p.vy - 0.1,
                  r: p.r * 0.55,
                  life: Math.max(0.2, p.life),
                  color: p.color,
                  split: true,
                })
              }
              break
            }
            const pulse = p.r * (1 + Math.sin(t * 3 + p.x * 0.05) * 0.16)
            ctx.strokeStyle = hexA(p.color, p.life * 0.85)
            ctx.lineWidth = 1.6
            ctx.beginPath()
            ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2)
            ctx.stroke()
            const cg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, pulse)
            cg.addColorStop(0, hexA(p.color, p.life * 0.28))
            cg.addColorStop(1, hexA(p.color, 0))
            ctx.fillStyle = cg
            ctx.beginPath()
            ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2)
            ctx.fill()
            // nucleus
            ctx.fillStyle = hexA(p.color, p.life * 0.6)
            ctx.beginPath()
            ctx.arc(p.x, p.y, pulse * 0.3, 0, Math.PI * 2)
            ctx.fill()
            alive.push(p)
            break
          }
          case 'frame': {
            p.y += p.vy
            ctx.strokeStyle = hexA(p.color, p.life * 0.75)
            ctx.lineWidth = 1
            ctx.strokeRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h)
            // faint floor line gives the outline its "building" read
            ctx.strokeStyle = hexA(p.color, p.life * 0.3)
            ctx.beginPath()
            ctx.moveTo(p.x - p.w, p.y + p.h / 2)
            ctx.lineTo(p.x + p.w, p.y + p.h / 2)
            ctx.stroke()
            alive.push(p)
            break
          }
        }
      }
      st.particles = alive

      // painterly ribbons (design)
      if (st.major === 'design') {
        for (const pt of st.trail) pt.age -= 0.014
        st.trail = st.trail.filter((p) => p.age > 0)
        if (st.trail.length > 2) {
          for (let layer = 0; layer < 2; layer++) {
            ctx.strokeStyle = hexA(layer === 0 ? st.colors[0] ?? '#E05A2B' : '#FFE9C4', 0.4 * (st.trail[0]?.age ?? 0))
            ctx.lineWidth = (layer === 0 ? 5 : 2) * (w / 440)
            ctx.lineJoin = 'round'
            ctx.beginPath()
            st.trail.forEach((p, i) => {
              const ox = Math.sin(t * 2 + i) * 4
              if (i === 0) ctx.moveTo(p.x + ox, p.y)
              else ctx.lineTo(p.x + ox, p.y)
            })
            ctx.stroke()
          }
        }
      }

      // ------ atmosphere visual layers ------
      if (st.atmos.mist) {
        for (let i = 0; i < 3; i++) {
          const my = h * (0.25 + i * 0.22) + Math.sin(t * 0.3 + i * 2) * 14
          const mg = ctx.createLinearGradient(0, my - 30, 0, my + 30)
          mg.addColorStop(0, 'rgba(255,255,255,0)')
          mg.addColorStop(0.5, `rgba(255,255,255,${0.1 - i * 0.02})`)
          mg.addColorStop(1, 'rgba(255,255,255,0)')
          ctx.fillStyle = mg
          ctx.fillRect(0, my - 30, w, 60)
        }
      }
      if (st.atmos.golden) {
        const gg = ctx.createRadialGradient(w * 0.5, h * 0.15, 0, w * 0.5, h * 0.15, h * 0.7)
        gg.addColorStop(0, 'rgba(255,217,160,0.22)')
        gg.addColorStop(1, 'rgba(255,217,160,0)')
        ctx.fillStyle = gg
        ctx.fillRect(0, 0, w, h)
      }
      if (st.atmos.rain) {
        ctx.fillStyle = 'rgba(20,30,52,0.22)'
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = 'rgba(200,220,255,0.3)'
        ctx.lineWidth = 1
        for (let i = 0; i < 36; i++) {
          const rx = ((i * 97.3 + t * 260) % (w + 40)) - 20
          const ry = ((i * 61.7 + t * 420) % (h + 40)) - 20
          ctx.beginPath()
          ctx.moveTo(rx, ry)
          ctx.lineTo(rx - 3, ry + 14)
          ctx.stroke()
        }
      }

      // ------ film grain ------
      if (grainRef.current) {
        const pattern = ctx.createPattern(grainRef.current, 'repeat')
        if (pattern) {
          ctx.save()
          ctx.globalAlpha = 0.5
          ctx.translate(Math.random() * 128, Math.random() * 128)
          ctx.fillStyle = pattern
          ctx.fillRect(-128, -128, w + 256, h + 256)
          ctx.restore()
        }
      }

      // scale hint cursor glow
      const pt = st.pointer
      if (pt.x > 0) {
        const cg = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 46 * (w / 440))
        cg.addColorStop(0, hexA('#FFFFFF', 0.14))
        cg.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = cg
        ctx.fillRect(pt.x - 46, pt.y - 46, 92, 92)
      }

      raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)

    const pos = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: ((e.clientX - rect.left) / rect.width) * canvas.width, y: ((e.clientY - rect.top) / rect.height) * canvas.height }
    }

    let activePointer: number | null = null
    const pluckAt = (x: number, y: number, velocity: number, now: number) => {
      const st = stateRef.current
      spawnAt(x, y, velocity)
      if ('vibrate' in navigator) navigator.vibrate?.(8)
      const count = music.scaleNotes.length
      const degree = Math.max(0, Math.min(count - 1, Math.floor((x / canvas.width) * count)))
      const height = Math.max(0, Math.min(1, y / canvas.height))
      st.onPluck(degree, 0.4 + (1 - height) * 0.6)
      st.lastPluck = { x, y, t: now }
    }

    const handleMove = (e: PointerEvent) => {
      const st = stateRef.current
      const { x, y } = pos(e)
      st.pointer = { x, y }
      if (activePointer !== e.pointerId) return
      const now = performance.now()
      const lp = st.lastPluck
      const dist = Math.hypot(x - lp.x, y - lp.y)
      if (dist > 46 * (canvas.width / 440) && now - lp.t > 130) {
        pluckAt(x, y, Math.min(1, dist / 200), now)
      } else if (st.major === 'design' && dist > 8) {
        st.trail.push({ x, y, age: 1 })
        if (st.trail.length > 40) st.trail.shift()
      }
    }

    const handleDown = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0 || activePointer !== null) return
      const { x, y } = pos(e)
      stateRef.current.pointer = { x, y }
      activePointer = e.pointerId
      canvas.setPointerCapture(e.pointerId)
      pluckAt(x, y, 0.55, performance.now())
    }

    const handleEnd = (e: PointerEvent) => {
      if (activePointer === e.pointerId) activePointer = null
      if (e.type === 'pointerleave' || e.pointerType !== 'mouse') stateRef.current.pointer = { x: 0, y: 0 }
    }

    canvas.addEventListener('pointermove', handleMove)
    canvas.addEventListener('pointerdown', handleDown)
    canvas.addEventListener('pointerup', handleEnd)
    canvas.addEventListener('pointercancel', handleEnd)
    canvas.addEventListener('lostpointercapture', handleEnd)
    canvas.addEventListener('pointerleave', handleEnd)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('pointermove', handleMove)
      canvas.removeEventListener('pointerdown', handleDown)
      canvas.removeEventListener('pointerup', handleEnd)
      canvas.removeEventListener('pointercancel', handleEnd)
      canvas.removeEventListener('lostpointercapture', handleEnd)
      canvas.removeEventListener('pointerleave', handleEnd)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <canvas ref={canvasRef} className="h-full w-full touch-none cursor-crosshair" />
}

function hexA(hex: string, alpha: number | string): string {
  const n = hex.replace('#', '')
  const r = parseInt(n.slice(0, 2), 16)
  const g = parseInt(n.slice(2, 4), 16)
  const b = parseInt(n.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}
```

## FILE: src/components/LivingKeepsake.tsx
```
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, CloudFog, Download, Bookmark, Pause, Play, Sparkles, Sunrise } from 'lucide-react'
import LivingPostcardCanvas from './LivingPostcardCanvas'
import { engine, scaleNotesByName, VIBE_ATMOS, type AtmosId, type ColorMusic } from '../utils/synesthesia'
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
  const announced = useRef(false)
  const audioSession = useRef<{ playing: boolean; atmos: Record<AtmosId, boolean> } | null>(null)
  const [note, setNote] = useState(card.note)
  const [hometown, setHometown] = useState(card.hometown)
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
    if (nextVibe !== card.vibe) setAtmos(atmosphereFor(nextVibe))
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
    setSaved(null)
    void engine.unlock().then(() => {
      if (audioSession.current === session && session.atmos[id] === next) engine.setAtmosphere(id, next)
    })
  }

  const updatedCard = (): MemoryCard => ({ ...card, note: note.trim(), hometown: hometown.trim(), atmospheres: (Object.keys(atmos) as AtmosId[]).filter((id) => atmos[id]) })

  const savePng = () => {
    const c = updatedCard()
    const png = renderPostcard(c, img, lang)
    const filename = `sigs-fieldnote-${card.scaleName.replace(/\s/g, '')}-${new Date(card.createdAt).toISOString().slice(0, 10)}.png`
    void (async () => {
      try {
        const blob = await (await fetch(png)).blob()
        const file = new File([blob], filename, { type: 'image/png' })
        if ('ontouchstart' in window && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: '清深拾光' })
          return
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
      downloadPostcard(png, filename)
    })()
  }

  const shareUrl = sharedMemoryUrl(updatedCard())
  const save = () => {
    if (!card.legacyPreview) setSaved(onSaveMemory(updatedCard()))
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
```

## FILE: src/components/CaptureTab.tsx
```
import { useEffect, useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Boxes, Brush, Building2, Camera, Check, Dna, Gem, Globe, Leaf, Loader2, Mic, Sparkles, Waves } from 'lucide-react'
import { PRESETS, resolvePresetImage, type ScenePreset } from '../utils/presets'
import { analyzePhoto, captureAmbientEnergy, engine, VIBE_ATMOS, type AtmosId } from '../utils/synesthesia'
import { loadImageFromSrc } from '../utils/presets'
import { MAJORS, VIBES, ZONES, majorById, type MajorId, type ParticleStyle, type VibeId, type ZoneId } from '../data/echoes'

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
  major: MajorId
  vibe: VibeId
  setMajor: (value: MajorId) => void
  setVibe: (value: VibeId) => void
  onAlchemize: (draft: CaptureDraftInput) => void
}

export default function CaptureTab({ lang, visible, major, vibe, setMajor, setVibe, onAlchemize }: CaptureProps) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [zone, setZone] = useState<ZoneId>('dasha')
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
      engine.configure(analyzePhoto(image), major)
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
    const request = ++previewRequest.current
    void engine.unlock().then(() => {
      if (!active.current || request !== previewRequest.current) return
      engine.configure({ swatches: [], scaleName: 'Dmaj9', scaleNotes: [62, 64, 66], bpm: 72, warmth: 0.5, brightness: 0.5 }, m, { seed: 1, vibe })
      engine.playChime(2, 0.6)
    })
  }

  // alchemize ceremony: 700ms palette-merge overlay, then crossfade into the keepsake
  const handleAlchemize = () => {
    if (!ready || !img || ceremony) return
    previewRequest.current++
    engine.cancelChord()
    void engine.unlock()
    const music = analyzePhoto(img)
    setCeremony({ palette: music.swatches, scaleName: music.scaleName, bpm: music.bpm })
    ceremonyTimer.current = window.setTimeout(() => {
      onAlchemize({ img, photoSrc: img.src, zone, major, vibe, ambient: micLevel })
      setCeremony(null)
    }, 700)
  }

  const ready = img !== null

  return (
    <div className="flex h-full flex-col">
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        <div className="grid gap-4 px-4 py-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)] lg:gap-12 lg:px-10 lg:py-8">
          <section className="min-w-0">
            <div className="mb-4 lg:hidden">
              <p className="font-mono text-[11px] tracking-wide text-heritage">{t('主题 3 · 无界·校园', 'Theme 3 · Boundless Campus')}</p>
              <h1 className="mt-2 font-serif text-[25px] font-semibold leading-snug">{t('如果清深的记忆，可以被听见？', 'What if you could hear your memories of SIGS?')}</h1>
            </div>
            <figure>
              <div className="relative h-[clamp(240px,42dvh,420px)] overflow-hidden rounded-sm bg-cardline lg:h-[clamp(300px,58dvh,690px)]">
                {img && <img src={img.src} alt={t('所选校园照片', 'Selected campus photograph')} className="h-full w-full object-cover object-[50%_72%]" />}
              </div>
              <figcaption className="mt-2.5 text-sm text-muted">{t(ZONES.find((item) => item.id === zone)?.cn ?? '', ZONES.find((item) => item.id === zone)?.en ?? '')}</figcaption>
            </figure>
            <div className="mt-3 grid grid-cols-4 gap-2 lg:gap-3">
              {PRESETS.map((p) => (
                <button key={p.id} onClick={() => void choosePreset(p)} aria-pressed={img?.src === (thumbFallbacks[p.id] ?? new URL(p.src, window.location.href).href)}
                  className="tactile min-w-0 text-left text-[11px] leading-tight text-muted lg:text-xs">
                  <img src={thumbFallbacks[p.id] ?? p.src} alt="" draggable={false}
                    className={`mb-1.5 aspect-[4/3] w-full rounded-sm border-2 object-cover ${zone === p.zone ? 'border-accent' : 'border-transparent'}`}
                    onError={() => thumbFallback(p)} />
                  {t(p.cn, p.en)}
                  {presetBusy === p.id && <span aria-label={t('载入中', 'Loading')} className="ml-1">…</span>}
                </button>
              ))}
            </div>
          </section>

          <section className="min-w-0 lg:border-l lg:border-cardline lg:pl-8">
            <div className="hidden lg:block">
              <p className="font-mono text-xs tracking-wide text-heritage">{t('主题 3 · 无界·校园', 'Theme 3 · Boundless Campus')}</p>
              <h1 className="mt-3 max-w-[18ch] font-serif text-[clamp(30px,3vw,48px)] font-semibold leading-[1.17]">{t('如果清深的记忆，可以被听见？', 'What if you could hear your memories of SIGS?')}</h1>
              <p className="mt-3 text-sm text-muted">{t('让清深的每一刻，都有自己的声音。', 'Every moment at SIGS has a sound of its own.')}</p>
            </div>
            <div className="mt-5 space-y-3 border-b border-cardline pb-4 text-[13px]">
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

            <h2 className="mt-4 text-sm font-semibold">{t('我的学科', 'My discipline')}</h2>
            <p className="mt-1 text-xs text-muted">{t('每个学科都以不同的音色与视觉诠释同一张照片。', 'Each discipline gives the photograph its own sound and visual interpretation.')}</p>
            <div className="no-scrollbar mt-1 flex snap-x gap-2 overflow-x-auto py-2 lg:flex-wrap">
              {MAJORS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => sampleMajor(m.id)}
                  aria-pressed={major === m.id}
                  style={{ minHeight: 40 }}
                  className={`tactile shrink-0 snap-start whitespace-nowrap rounded-full border px-3 py-2 text-[12px] font-medium ${
                    major === m.id ? 'border-accent bg-accent text-white' : 'border-cardline bg-white text-muted'
                  }`}
                >
                  {t(m.cn, m.en)}
                </button>
              ))}
            </div>

            {/* signature preview badge — content, not chrome */}
            <div className="mt-2 flex items-center gap-3 rounded-xl border border-cardline bg-white px-3 py-2.5">
              <span
                className="shimmer flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{ background: `${paletteFor(majorById(major).particles)}22` }}
              >
                {(() => {
                  const Icon = glyphFor(majorById(major).particles)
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

            <h2 className="mt-4 text-sm font-semibold">{t('此刻心境', 'Mood')}</h2>
            <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto py-2 lg:flex-wrap">
              {VIBES.map((v) => (
                <button
                  key={v.id}
                  aria-pressed={vibe === v.id}
                  onClick={() => {
                    setVibe(v.id)
                  }}
                  style={{ minHeight: 40 }}
                  className={`tactile shrink-0 snap-start whitespace-nowrap rounded-full border px-3 py-2 text-[12px] ${
                    vibe === v.id ? 'border-accent bg-accent text-white' : 'border-cardline bg-white text-muted'
                  }`}
                >
                  {t(v.cn, v.en)}
                </button>
              ))}
            </div>

            <h2 className="mt-3 text-sm font-semibold">{t('校园角落', 'Campus location')}</h2>
            <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto py-2 lg:flex-wrap">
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

          </section>
        </div>
      </div>

      {img && (
        <div className="shrink-0 border-t border-cardline bg-paper px-4 py-2.5 lg:flex lg:justify-end lg:px-10 lg:py-3">
          <button
            onClick={handleAlchemize}
            className="tactile flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-6 py-3 font-serif text-[15px] font-bold tracking-wide text-white lg:w-auto lg:min-w-56"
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

function paletteFor(m: ParticleStyle): string {
  return { ai: '#4A90D9', marine: '#3E7A9E', design: '#E05A2B', materials: '#8A6D3B', env: '#4E7A4E', bio: '#B8637A', habitat: '#5A7291', global: '#C99A2C' }[m]
}

function glyphFor(m: ParticleStyle): LucideIcon {
  return { ai: Boxes, marine: Waves, design: Brush, materials: Gem, env: Leaf, bio: Dna, habitat: Building2, global: Globe }[m]
}
```

## FILE: .trae/rules/project_rules.md
```
# Project Rules: 清深拾光 · SIGS Field-Note (Campus Sound & Scene Alchemist)

## 1. Visual Design System (Warm Editorial Camera × Tactile Campus Journal)
- **Aesthetic Mandate:** Warm, tactile, human-centered mobile-first web app inspired by *Poetic Camera*, *Teenage Engineering Field*, and *Muji / Kinfolk* editorial design. NO empty black oscilloscope boxes, NO neon purple AI gradients, NO crude LLM-drawn cartoon canvas buildings.
- **Responsive Native Shell (decided 2026-12-08: native layout per device class — no phone-frame simulation):**
  - Desktop (`>= 1024px`): Full native editorial exhibition — top header nav (`max-w-[1440px] mx-auto`), generous multi-column layouts (`lg:` grid splits), warm paper surface `#FAF8F4`. Keep editorial typography scale (serif titles `text-4xl/5xl`) and at most two content tabs (Capture / Memory Palace).
  - Tablet (`640px–1023px`): Same editorial shell with single-column content; nav collapses to bottom tab bar.
  - Mobile (`< 640px`): Full-bleed `w-full h-dvh overflow-hidden bg-[#FAF8F4]` with bottom tab bar (`pb-[max(env(safe-area-inset-bottom),6px)]`), mobile-first capture flow unchanged.
  - All device classes share the same warm paper aesthetic, exact color tokens, and serif/mono editorial typography below.
- **Exact Color Tokens:**
  - App Canvas: `#FAF8F4` (archival cotton paper)
  - Card Surface: `#FFFFFF` with `1px solid #E5E0D6`
  - Primary Ink: `#1C1B18`
  - Secondary Muted Ink: `#6E6A61`
  - Primary Accent: `#E05A2B` (Shenzhen sunset vermilion)
  - Tsinghua Heritage Badge Accent: `#660874` (small location/major tags only)
- **Typography:** `Noto Serif SC` + `Georgia` for editorial titles; `Inter` + `Noto Sans SC` + `JetBrains Mono` (`tabular-nums`) for telemetry metadata.

## 2. Preset Photography & Same-Origin Canvas Safety
- **NO Procedural Canvas Buildings:** Do NOT draw fake houses/trees on `<canvas>` for the 4 SIGS presets. Instead, load local images from `/presets/dasha-river.jpg`, `/presets/info-building.jpg`, `/presets/lychee-grove.jpg`, and `/presets/dorm-rooftop.jpg`—AND include a clean, automatic high-resolution **atmospheric photographic gradient + subtle optical bokeh/film-grain offscreen generator** as an instant fallback if those local `.jpg` files haven't been dropped into `public/presets/` yet, so `canvas.toDataURL()` NEVER fails with a broken image or CORS taint!

## 3. Studio-Grade Web Audio DSP Rules (`src/utils/synesthesia.ts`)
- **Zero Harsh Oscillators:** Every synth voice MUST pass through a warm low-pass `BiquadFilterNode` (`frequency: 600Hz–1600Hz`, `Q: 0.7`), a stereo feedback delay/reverb bus, and a master `DynamicsCompressorNode` (`threshold: -18dB`, `ratio: 4`).
- **Smooth Envelopes:** Always use `linearRampToValueAtTime` (`>= 0.08s` attack) and `exponentialRampToValueAtTime` (`>= 0.6s` release) so notes never click or pop.
- **Sample-specific envelope exception:** Recorded one-shots may use a short anti-click fade and a duration-aware tail fade to preserve their native attack and decay. The synthesized-note minimums still apply to oscillator voices. The shared low-pass, stereo delay and master compressor requirements apply to both.
- **Autoplay Unlock:** Resume `AudioContext` immediately on the user's click on `[✨ 炼成声景明信片 / Alchemize Memory]` or any touch gesture.

## 4. Major-Specific Physics & Audio Signatures
Selecting a Major MUST change both the interactive particle physics on the photo and the harmonic timbre:
- `AI & 数据 (AIID/CS)`: Glowing geometric vector-lattice nodes + crystalline FM bell harmonics.
- `海洋与双碳 (Marine/Green)`: Concentric water-caustic ripples + deep warm sub-pad & droplet chimes.
- `设计与艺术 (Design)`: Painterly light ribbons + warm electric-piano (triangle+sine chorus) chords.
- `材料与制造 (Materials)`: Crystalline prism shards + resonant marimba/woodblock overtones.
- `国际交流生 (Global)`: Drifting golden lantern/petal motes + Indonesian Pelog-inspired pentatonic plucked harmonics.

## 5. Persistence & Same-Origin PNG Export
- Save all user-created cards and pinned map echoes in `localStorage` (`sigs_fieldnote_archive_v1`) so refreshing the page preserves user creations.
- Render the downloadable `1080×1440` Postcard PNG via a dedicated offscreen HTML5 `<canvas>` compositor using strictly same-origin pixel data.```

