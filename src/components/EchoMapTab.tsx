import { useEffect, useMemo, useRef, useState } from 'react'
import { Compass, Music4, Trash2, X } from 'lucide-react'
import { engine, scaleNotesByName } from '../utils/synesthesia'
import { ZONES, majorById, zoneById, type EchoPin, type ZoneId } from '../data/echoes'

interface MapProps {
  lang: 'zh' | 'en'
  pins: EchoPin[]
  highlightId: string | null
  onHighlightConsumed?: () => void
  onDeletePin?: (pinId: string) => void
}

/** architectural vector map geometry (SVG viewBox 0 0 380 520) */
function CampusMapArt() {
  return (
    <g>
      {/* paper grid */}
      {Array.from({ length: 13 }, (_, i) => (
        <line key={`v${i}`} x1={i * 30} y1={0} x2={i * 30} y2={520} stroke="#E5E0D6" strokeWidth="0.5" />
      ))}
      {Array.from({ length: 18 }, (_, i) => (
        <line key={`h${i}`} x1={0} y1={i * 30} x2={380} y2={i * 30} stroke="#E5E0D6" strokeWidth="0.5" />
      ))}

      {/* Dasha River */}
      <path d="M -10 210 C 60 190, 90 240, 110 300 S 150 420, 90 530" fill="none" stroke="#B7D3E4" strokeWidth="14" strokeLinecap="round" opacity="0.8" />
      <path d="M -10 210 C 60 190, 90 240, 110 300 S 150 420, 90 530" fill="none" stroke="#8FB6C9" strokeWidth="2" strokeDasharray="1 8" strokeLinecap="round" />

      {/* main roads */}
      <path d="M 150 20 L 150 500" stroke="#E5E0D6" strokeWidth="7" />
      <path d="M 40 80 L 360 150" stroke="#E5E0D6" strokeWidth="5" />
      <path d="M 120 400 L 370 380" stroke="#E5E0D6" strokeWidth="5" />

      {/* Info Building */}
      <rect x="180" y="70" width="70" height="52" rx="4" fill="#FFFFFF" stroke="#1C1B18" strokeWidth="1.4" />
      <line x1="180" y1="96" x2="250" y2="96" stroke="#1C1B18" strokeWidth="0.8" />
      {/* H-Building (H shape) */}
      <rect x="238" y="212" width="52" height="52" rx="4" fill="#FFFFFF" stroke="#1C1B18" strokeWidth="1.4" />
      <path d="M 251 226 v 24 M 277 226 v 24 M 251 238 h 26" stroke="#1C1B18" strokeWidth="1.6" fill="none" />
      {/* International Dorms cluster */}
      <rect x="300" y="56" width="26" height="40" rx="3" fill="#FFFFFF" stroke="#1C1B18" strokeWidth="1.2" />
      <rect x="332" y="56" width="26" height="40" rx="3" fill="#FFFFFF" stroke="#1C1B18" strokeWidth="1.2" />
      <rect x="300" y="102" width="58" height="18" rx="3" fill="#FFFFFF" stroke="#1C1B18" strokeWidth="1.2" />
      {/* Sports Field */}
      <circle cx="306" cy="418" r="34" fill="#FFFFFF" stroke="#1C1B18" strokeWidth="1.4" />
      <circle cx="306" cy="418" r="22" fill="none" stroke="#E5E0D6" strokeWidth="1" />
      <line x1="284" y1="418" x2="328" y2="418" stroke="#E5E0D6" strokeWidth="1" />
      {/* Lychee Grove (canopy dots, not cartoon trees) */}
      <ellipse cx="92" cy="330" rx="44" ry="30" fill="#EAF3E6" stroke="#7FA97C" strokeWidth="1.2" />
      {[
        [74, 322], [92, 318], [110, 326], [80, 340], [100, 342], [116, 338],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={7 - (i % 3)} fill="#BFE0BC" opacity="0.8" />
      ))}
      {/* gate */}
      <rect x="138" y="486" width="24" height="8" rx="2" fill="#1C1B18" />

      {/* labels */}
      <text x="215" y="64" fontSize="9.5" fontWeight="600" fill="#1C1B18" textAnchor="middle">信息大楼</text>
      <text x="215" y="138" fontSize="7" fill="#6E6A61" textAnchor="middle" fontFamily="JetBrains Mono">INFO BLDG</text>
      <text x="264" y="206" fontSize="9.5" fontWeight="600" fill="#1C1B18" textAnchor="middle">H 楼</text>
      <text x="330" y="46" fontSize="9.5" fontWeight="600" fill="#1C1B18" textAnchor="middle">国际一期</text>
      <text x="330" y="132" fontSize="7" fill="#6E6A61" textAnchor="middle" fontFamily="JetBrains Mono">INTL DORMS</text>
      <text x="306" y="470" fontSize="9.5" fontWeight="600" fill="#1C1B18" textAnchor="middle">运动场</text>
      <text x="60" y="302" fontSize="9.5" fontWeight="600" fill="#4E7050">荔枝林道</text>
      <text x="34" y="196" fontSize="9.5" fontWeight="600" fill="#4E7FA0">大沙河</text>
      <text x="150" y="512" fontSize="7" fill="#6E6A61" textAnchor="middle" fontFamily="JetBrains Mono">SIGS GATE</text>

      {/* north arrow */}
      <g transform="translate(344,470)">
        <circle r="12" fill="#FFFFFF" stroke="#E5E0D6" />
        <path d="M 0 -7 L 3 3 L 0 1 L -3 3 Z" fill="#E05A2B" />
        <text y="-14" fontSize="6.5" fill="#6E6A61" textAnchor="middle" fontFamily="JetBrains Mono">N</text>
      </g>
    </g>
  )
}

export default function EchoMapTab({ lang, pins, highlightId, onDeletePin }: MapProps) {
  const [selected, setSelected] = useState<EchoPin | null>(null)
  const [pulseTick, setPulseTick] = useState(0)
  const t = (cn: string, en: string) => (lang === 'zh' ? cn : en)

  const replayRequest = useRef(0)

  // the map hums hello: one soft Dmaj9 chord per mount
  useEffect(() => {
    const request = ++replayRequest.current
    void engine.unlock().then(() => {
      if (request !== replayRequest.current) return
      engine.configure({ swatches: [], scaleName: 'Dmaj9', scaleNotes: [50, 52, 57, 62, 66], bpm: 68, warmth: 0.5, brightness: 0.5 }, 'design')
      engine.playChord(0.5)
    })
    return () => {
      replayRequest.current++
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // gentle idle life: a random pin breathes every ~3.5s
  useEffect(() => {
    const timer = window.setInterval(() => setPulseTick((s) => s + 1), 3500)
    return () => window.clearInterval(timer)
  }, [])

  const zoneCounts = useMemo(() => {
    const m = new Map<ZoneId, number>()
    for (const p of pins) m.set(p.zone, (m.get(p.zone) ?? 0) + 1)
    return m
  }, [pins])

  // which pin breathes this tick: pseudo-random, never the highlighted one
  const eligible = pins.map((p, i) => ({ p, i })).filter((x) => x.p.id !== highlightId)
  const idlePulseIndex = pulseTick > 0 && eligible.length > 0 ? eligible[(pulseTick * 7919) % eligible.length].i : -1

  const openPin = (pin: EchoPin) => {
    setSelected(pin)
    const request = ++replayRequest.current
    void engine.unlock().then(() => {
      if (request !== replayRequest.current) return
      engine.configure(
        { swatches: pin.palette, scaleName: pin.scaleName, scaleNotes: scaleNotesByName(pin.scaleName), bpm: pin.bpm, warmth: 0.5, brightness: 0.5 },
        pin.major,
      )
      engine.playChord()
    })
  }

  return (
    <div className="scroll-thin relative h-full overflow-y-auto pb-6 paper-grain">
      <div className="px-5 pt-6 pb-2">
        <h2 className="font-serif text-[22px] font-bold">{t('清深声景地图', 'SIGS Echo Map')}</h2>
        <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
          <Compass size={12} className="text-accent" />
          {t('每一枚声音图钉，都是一段被拾起的校园时光', 'Every sound pin is a picked-up campus moment')}
        </p>
      </div>

      <div className="mx-4 rounded-2xl border border-cardline bg-white p-3 card-shadow">
        <svg viewBox="0 0 380 520" className="mx-auto max-h-[660px] w-full">
          <CampusMapArt />
          {/* subtle heritage-purple wash over the paper grid */}
          <rect width="380" height="520" fill="rgba(102,8,116,0.03)" />
          {/* landmarks: 塘朗山 ridge, 大学城站 metro (Line-5), 共享图书馆 */}
          <g opacity="0.9">
            <path d="M -4 26 Q 60 4 130 20 Q 210 34 260 18 Q 320 4 384 22 L 384 -6 L -4 -6 Z" fill="#5E7F55" opacity="0.18" />
            <path d="M -4 26 Q 60 4 130 20 Q 210 34 260 18 Q 320 4 384 22" fill="none" stroke="#5E7F55" strokeWidth="1.6" opacity="0.55" />
            <text x="40" y="44" fontSize="10" fill="#5E7F55" fontFamily="serif">塘朗山</text>
          </g>
          <g opacity="0.95">
            <rect x="236" y="118" width="26" height="16" fill="none" stroke="#1C1B18" strokeWidth="1.2" />
            <line x1="239" y1="124" x2="259" y2="124" stroke="#1C1B18" strokeWidth="0.7" opacity="0.6" />
            <line x1="239" y1="129" x2="259" y2="129" stroke="#1C1B18" strokeWidth="0.7" opacity="0.6" />
            <text x="249" y="146" fontSize="9.5" fill="#6E6A61" textAnchor="middle">共享图书馆</text>
          </g>
          <g opacity="0.95">
            <circle cx="122" cy="462" r="11" fill="#660874" stroke="#FFFFFF" strokeWidth="1.6" />
            <text x="122" y="466.5" fontSize="10" fontWeight="700" fill="#FFFFFF" textAnchor="middle">M</text>
            <text x="122" y="484" fontSize="9.5" fill="#660874" textAnchor="middle">大学城站 · 5号线</text>
          </g>
          {pins.map((p, i) => {
            const zone = zoneById(p.zone)
            const pulse = p.id === highlightId
            return (
              <g
                key={p.id}
                transform={`translate(${zone.mapX + (zoneCounts.get(p.zone)! > 1 ? (p.id.charCodeAt(p.id.length - 1) % 3) * 12 - 12 : 0)},${zone.mapY + (zoneCounts.get(p.zone)! > 1 ? (p.id.charCodeAt(p.id.length - 2) % 3) * 10 - 10 : 0)})`}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation()
                  openPin(p)
                }}
              >
                {pulse && <circle r="10" fill="#E05A2B" opacity="0.5" className="pin-pulse" />}
                {/* one-shot idle breath on a random non-highlighted pin */}
                {!pulse && idlePulseIndex === i && (
                  <circle key={`breath-${pulseTick}`} r="10" fill="#E05A2B" opacity="0.45" className="pin-pulse-once" />
                )}
                <circle r="6.5" fill={p.user ? '#660874' : '#E05A2B'} stroke="#FFFFFF" strokeWidth="1.6" />
                <circle r="10.5" fill="none" stroke={p.user ? '#660874' : '#E05A2B'} strokeWidth="1" opacity="0.4" />
              </g>
            )
          })}
          {/* zone labels for empty zones */}
          {ZONES.filter((z) => !zoneCounts.get(z.id)).map((z) => (
            <g key={z.id} transform={`translate(${z.mapX},${z.mapY})`} opacity="0.55">
              <circle r="5" fill="none" stroke="#6E6A61" strokeWidth="1.2" strokeDasharray="2 2" />
            </g>
          ))}
        </svg>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 border-t border-cardline px-1 pt-2">
          <span className="flex items-center gap-1 text-[11px] text-muted">
            <span className="h-2 w-2 rounded-full bg-accent" /> {t('校园回声', 'Student echoes')}
          </span>
          <span className="flex items-center gap-1 text-[11px] text-muted">
            <span className="h-2 w-2 rounded-full bg-heritage" /> {t('你的声景', 'Your soundscape')}
          </span>
          <span className="ml-auto font-mono text-[10px] tabular-nums text-muted">
            22.593°N · {pins.length} PINS
          </span>
        </div>
      </div>

      {/* bottom sheet */}
      {selected && (
        <div className="absolute inset-0 z-20 flex flex-col justify-end" onClick={() => setSelected(null)}>
          <div className="absolute inset-0 bg-black/20" />
          <div
            className="sheet-up relative max-h-[68%] overflow-y-auto scroll-thin rounded-t-3xl border-t border-cardline bg-paper px-5 pb-6 pt-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between">
              <div className="mx-auto h-1 w-10 rounded-full bg-cardline" />
              <button onClick={() => setSelected(null)} className="absolute right-4 top-3 text-muted">
                <X size={16} />
              </button>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex gap-1">
                {selected.palette.map((hex, i) => (
                  <span key={i} className="h-7 w-7 rounded-full border border-cardline" style={{ background: hex }} />
                ))}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-serif text-[16px] font-bold">{selected.name}</span>
                  <span className="rounded-full bg-heritage px-2 py-0.5 text-[11px] font-medium text-white">
                    {t(majorById(selected.major).cn, majorById(selected.major).en)}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] tabular-nums text-muted">
                  <span>{selected.hometown}</span>
                  <span>·</span>
                  <span>{t(zoneById(selected.zone).cn, zoneById(selected.zone).en)}</span>
                  <span>·</span>
                  <span>{selected.scaleName} {selected.bpm} BPM</span>
                </div>
              </div>
              <button
                className="tactile flex items-center gap-1 rounded-full bg-accent px-3 py-2 text-[12px] font-semibold text-white"
                style={{ minHeight: 40 }}
                onClick={() => {
                  replayRequest.current++
                  engine.configure(
                    { swatches: selected.palette, scaleName: selected.scaleName, scaleNotes: scaleNotesByName(selected.scaleName), bpm: selected.bpm, warmth: 0.5, brightness: 0.5 },
                    selected.major,
                  )
                  engine.playChord()
                }}
              >
                <Music4 size={11} />
                {t('重播和弦', 'Replay')}
              </button>
              {selected.user && onDeletePin && (
                <button
                  className="tactile flex items-center gap-1 rounded-full border border-cardline bg-white px-3 py-2 text-[12px] font-semibold text-muted hover:text-accent"
                  style={{ minHeight: 40 }}
                  onClick={() => {
                    const msg = lang === 'zh' ? '删除这条声景回声？相关明信片也会一并移除。' : 'Delete this echo? Its archived postcard will be removed too.'
                    if (window.confirm(msg)) {
                      onDeletePin(selected.id)
                      setSelected(null)
                    }
                  }}
                >
                  <Trash2 size={11} />
                  {t('删除', 'Delete')}
                </button>
              )}
            </div>

            <p className="mt-3 font-serif text-[14px] leading-relaxed">“{selected.note}”</p>
            {selected.thumb && (
              <img src={selected.thumb} alt="scene" className="mt-2 h-28 w-full rounded-xl border border-cardline object-cover" />
            )}

            <div className="mt-3 rounded-xl border border-[#E7D8EC] bg-[#F9F2FA] p-3">
              <div className="mb-1 font-mono text-[11px] font-bold tracking-[0.18em] text-heritage">
                {t('家乡×清深文化彩蛋', 'HOMETOWN × MAJOR CULTURAL NOTE')}
              </div>
              <p className="text-[12px] leading-relaxed text-ink">{lang === 'zh' ? selected.culturalCN : selected.culturalEN}</p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{lang === 'zh' ? selected.culturalEN : selected.culturalCN}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
