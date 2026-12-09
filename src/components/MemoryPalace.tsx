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
  const [chapterIndex, setChapterIndex] = useState<number | null>(null)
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
  const chapter = chapterIndex === null ? null : journeyOrder[chapterIndex]

  useLayoutEffect(() => {
    if (root.current) root.current.scrollTop = scroll.current
    return () => { playback.current++; engine.stopJourney() }
  }, [scroll])

  const clearJourney = () => {
    setChapterIndex(null)
    setJourneyOrder([])
    setListening(false)
  }

  const stop = () => {
    playback.current++
    engine.stopJourney()
    clearJourney()
    setAudioError(false)
  }

  const play = (plan: JourneyPlan) => {
    const request = ++playback.current
    setAudioError(false)
    setListening(true)
    setChapterIndex(null)
    setJourneyOrder(plan.chapters)
    void engine.playJourney(plan, (index) => {
      if (request === playback.current) setChapterIndex(index)
    }, () => {
      if (request === playback.current) clearJourney()
    }).catch(() => {
      if (request === playback.current) { clearJourney(); setAudioError(true) }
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
        <button disabled={!listening && !journey.chapters.length} onClick={() => listening ? stop() : play(journey)} className="flex min-h-11 items-center gap-2 rounded-lg bg-heritage px-4 py-2 text-sm font-semibold text-white disabled:opacity-45">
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
            : chapterIndex !== null
              ? t(`第 ${chapterIndex + 1} 章 / 共 ${journeyOrder.length} 章`, `Chapter ${chapterIndex + 1} / ${journeyOrder.length}`)
              : t('正在准备声音…', 'Preparing the sound…')}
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
            ? <PalaceStudy study={study} cards={memories} selected={selectedZone} journeyCards={journeyOrder} activeChapter={chapter ?? null} highlightZone={highlightZone} onSelect={select} lang={lang} />
            : <CampusDiorama cards={memories} selected={selectedZone} journeyCards={journeyOrder} activeChapter={chapter ?? null} highlightZone={highlightZone} onSelect={select} lang={lang} />}
          {!studyMode && <h2 className="mb-2 mt-5 font-serif text-lg font-semibold">{t('其他记忆地点', 'Other memory locations')}</h2>}
          <div className={`grid gap-2 ${studyMode ? 'mt-4 grid-cols-2' : 'grid-cols-2 md:grid-cols-3'}`} aria-label={t('校园角落', 'Campus places')}>
            {zones.filter((entry) => studyMode || !CAMPUS_ANCHORS.some(({ zone }) => zone === entry.id)).map((entry) => {
              const locationCards = memories.filter((card) => card.zone === entry.id)
              const chosen = selectedZone === entry.id || chapter?.zone === entry.id
              return <button key={entry.id} onClick={() => select(entry.id)} aria-pressed={selectedZone === entry.id} data-sounding={chapter?.zone === entry.id} className={`journey-location min-w-0 overflow-hidden rounded-lg border text-left ${chosen ? 'border-heritage' : 'border-cardline'} ${highlightZone === entry.id ? 'new-memory-light' : ''}`}>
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
