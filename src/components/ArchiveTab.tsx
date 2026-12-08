import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, NotebookText, Play, Trash2 } from 'lucide-react'
import { engine, scaleNotesByName } from '../utils/synesthesia'
import { downloadPostcard, renderPostcard } from '../utils/postcard'
import { loadImageFromSrc } from '../utils/presets'
import { arrangementTempo, majorById, scaleLabel, vibeById, zoneById, ZONES, type MemoryCard } from '../data/echoes'

interface ArchiveProps {
  lang: 'zh' | 'en'
  cards: MemoryCard[]
  onDelete: (cardId: string) => void
}

export default function ArchiveTab({ lang, cards, onDelete }: ArchiveProps) {
  const t = (cn: string, en: string) => (lang === 'zh' ? cn : en)

  const [failedDownloads, setFailedDownloads] = useState<string[]>([])

  const replayRequest = useRef(0)
  useEffect(() => () => { replayRequest.current++ }, [])

  const zonesVisited = useMemo(() => new Set(cards.map((c) => c.zone)).size, [cards])
  const collectedColors = useMemo(() => {
    const seen = new Set<string>()
    const out: string[] = []
    for (const c of cards) {
      for (const hex of c.palette) {
        if (!seen.has(hex)) {
          seen.add(hex)
          out.push(hex)
        }
      }
    }
    return out
  }, [cards])

  const replay = (card: MemoryCard) => {
    const request = ++replayRequest.current
    void engine.unlock().then(() => {
      if (request !== replayRequest.current) return
      engine.configure(
        { swatches: card.palette, scaleName: card.scaleName, scaleNotes: scaleNotesByName(card.scaleName), bpm: card.bpm, warmth: card.warmth, brightness: 0.5 },
        card.major,
        card.ambientRecorded === undefined ? undefined : { seed: card.seed, vibe: card.vibe, energy: card.ambientRecorded ? card.ambient : undefined },
      )
      engine.playChord()
    })
  }

  const redownload = async (card: MemoryCard) => {
    setFailedDownloads((ids) => ids.filter((id) => id !== card.id))
    const filename = `sigs-fieldnote-${card.scaleName.replace(/\s/g, '')}-${new Date(card.createdAt).toISOString().slice(0, 10)}.png`
    for (const src of new Set([card.photoSrc, card.thumb])) {
      if (!src) continue
      try {
        const img = await loadImageFromSrc(src)
        downloadPostcard(renderPostcard(card, img, lang), filename)
        return
      } catch {
        // The original can be missing or revoked. Try the stored thumbnail next.
      }
    }
    setFailedDownloads((ids) => ids.includes(card.id) ? ids : [...ids, card.id])
  }

  return (
    <div className="scroll-thin h-full overflow-y-auto pb-6 paper-grain">
      <div className="px-5 pt-6 pb-2">
        <h2 className="font-serif text-[22px] font-bold">{t('拾光手账', 'My Field-Note Archive')}</h2>
        <p className="mt-1 text-[11px] text-muted">{t('你的明信片仅保存在此浏览器。', 'Your postcards are saved in this browser.')}</p>
      </div>

      {/* zone progress */}
      <div className="mx-4 rounded-2xl border border-cardline bg-white p-4 card-shadow">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold">{t('校园角落探索', 'Campus Zone Progress')}</span>
          <span className="font-mono text-[13px] font-bold tabular-nums text-accent">
            {zonesVisited} / {ZONES.length}
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper">
          <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(zonesVisited / ZONES.length) * 100}%` }} />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {ZONES.map((z) => {
            const visited = cards.some((c) => c.zone === z.id)
            return (
              <span
                key={z.id}
                className={`rounded-full border px-2.5 py-1 text-[11px] ${visited ? 'border-accent bg-accent text-white' : 'border-cardline bg-white text-muted'}`}
              >
                {visited ? '✓ ' : ''}
                {t(z.cn, z.en)}
              </span>
            )
          })}
        </div>
        {collectedColors.length > 0 && (
          <div className="mt-3 border-t border-cardline pt-3">
            <div className="mb-1.5 text-[11px] font-medium text-muted">{t('拾到的色彩 · Collected Palettes', 'Collected Palettes')}</div>
            <div className="flex flex-wrap gap-1.5">
              {collectedColors.slice(0, 12).map((hex, i) => (
                <span key={i} className="h-5 w-5 rounded-full border border-cardline" style={{ background: hex }} title={hex} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* gallery */}
      {cards.length === 0 ? (
        <div className="mx-4 mt-4 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-cardline py-12 text-center">
          <NotebookText size={26} className="text-muted/50" />
          <p className="text-[12px] text-muted">{t('手账还空着，去捕捉一个校园角落吧', 'The archive is empty — go capture a campus corner')}</p>
        </div>
      ) : (
        <div className="mx-4 mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
          {cards.map((card) => {
            const zone = zoneById(card.zone)
            return (
              <div key={card.id} className="overflow-hidden rounded-2xl border border-cardline bg-white card-shadow">
                <div className="relative">
                  <img src={card.thumb} alt={card.scaleName} className="h-32 w-full object-cover" />
                  <span className="absolute left-2 top-2 rounded-full bg-heritage px-2 py-0.5 text-[11px] font-medium text-white">
                    {t(majorById(card.major).cn, majorById(card.major).en)}
                  </span>
                  <span className="absolute bottom-2 left-2 font-mono text-[10px] font-bold tabular-nums text-white drop-shadow">
                    {scaleLabel(card.scaleName)} · {card.ambientRecorded === undefined ? card.bpm : arrangementTempo(card.bpm, card.vibe)}
                  </span>
                  <button
                    onClick={() => {
                      const msg = lang === 'zh' ? '删除这张明信片？相关地图回声也会一并移除。' : 'Delete this postcard? Its echo-map pin will be removed too.'
                      if (window.confirm(msg)) onDelete(card.id)
                    }}
                    style={{ minWidth: 40, minHeight: 40 }}
                    className="tactile absolute right-1.5 top-1.5 flex items-center justify-center rounded-md bg-black/35 p-2 text-white/90 backdrop-blur-sm hover:text-white"
                    aria-label={lang === 'zh' ? '删除明信片' : 'Delete postcard'}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="p-2.5">
                  <div className="flex gap-1">
                    {card.palette.slice(0, 3).map((hex, i) => (
                      <span key={i} className="h-3.5 w-3.5 rounded-full border border-cardline" style={{ background: hex }} />
                    ))}
                    <span className="ml-auto font-mono text-[11px] text-muted">{t(zone.cn, zone.en)}</span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 font-serif text-[11px] leading-snug">
                    {card.note || t('（无留言）', '(no note)')}
                  </p>
                  <div className="mt-1 text-[11px] text-muted">
                    {new Date(card.createdAt).toLocaleDateString('zh-CN')} · {t(vibeById(card.vibe).cn, vibeById(card.vibe).en)}
                  </div>
                  <div className="mt-2 flex gap-1.5">
                    <button
                      onClick={() => replay(card)}
                      style={{ minHeight: 40 }}
                      className="tactile flex flex-1 items-center justify-center gap-1 rounded-lg border border-cardline bg-paper py-2 text-[12px] font-medium"
                    >
                      <Play size={11} className="text-accent" />
                      {t('重播', 'Replay')}
                    </button>
                    <button
                      onClick={() => void redownload(card)}
                      style={{ minHeight: 40 }}
                      className="tactile flex flex-1 items-center justify-center gap-1 rounded-lg border border-cardline bg-paper py-2 text-[12px] font-medium"
                    >
                      <Download size={11} className="text-accent" />
                      {failedDownloads.includes(card.id) ? t('重试', 'Retry') : 'PNG'}
                    </button>
                  </div>
                  {failedDownloads.includes(card.id) && (
                    <p role="status" className="mt-2 text-[12px] text-muted">
                      {t('照片暂时无法载入，请重试。', 'Could not load the photo. Try again.')}
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
