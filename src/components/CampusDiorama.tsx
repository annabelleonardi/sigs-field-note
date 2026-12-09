import type { CSSProperties } from 'react'
import { zoneById, type MemoryCard, type ZoneId } from '../data/echoes'
import './campus-diorama.css'

/**
 * Hand-redrawn editorial map of SIGS (paper-relief style, app design tokens).
 * Geometry traced from the official campus plan (cview.sigs.tsinghua.edu.cn):
 *  - sports field ellipse west (~231, 514)
 *  - central axis running south to the main gate 学院正门 (~770, 638)
 *  - Dasha River ribbon along the south edge, bending up the east side
 *  - campus lake center (~620, 380)
 *  - 国际一期 southeast beyond the river, reached past 北大 / 哈工大 (labels only)
 * Anchor chips are positioned to match these coordinates.
 */
export const CAMPUS_ANCHORS = [
  { zone: 'sports', x: 16.5, y: 69 },
  { zone: 'info', x: 55, y: 86 },
  { zone: 'dasha', x: 35, y: 91 },
] as const

const INK = '#1C1B18'
const MUTED = '#6E6A61'
const CARDLINE = '#E5E0D6'
const BLOCK = '#F3EFE6'
const WATER = '#CFDDD9'
const WATER_CORE = '#DEEAE7'
const VERMILION = '#E05A2B'

function Building({ x, y, w, h, label, lx, ly, major = false }: { x: number; y: number; w: number; h: number; label?: string; lx?: number; ly?: number; major?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={5} fill={major ? '#E9E2D3' : BLOCK} stroke={CARDLINE} strokeWidth={1.5} />
      {label && (
        <text x={lx ?? x + w / 2} y={ly ?? y + h / 2 + 6} textAnchor="middle" fontSize={19} fontFamily="'JetBrains Mono', monospace" fill={INK} opacity={major ? 0.78 : 0.5}>
          {label}
        </text>
      )}
    </g>
  )
}

function Tree({ x, y, r = 11 }: { x: number; y: number; r?: number }) {
  return <circle cx={x} cy={y} r={r} fill="#A9B99A" opacity={0.4} />
}

function EditorialCampusMap() {
  return (
    <svg className="campus-map-svg" viewBox="0 0 1400 742" role="img" aria-label="清深校园手绘图">
      <rect width="1400" height="742" fill="#FAF8F4" />

      {/* campus ground blocks */}
      <rect x={90} y={90} width={1210} height={520} rx={18} fill={BLOCK} opacity={0.55} />

      {/* roads: hairline editorial strokes */}
      <g stroke={CARDLINE} strokeWidth={7} strokeLinecap="round">
        <line x1={40} y1={70} x2={1360} y2={70} />            {/* 丽水路 */}
        <line x1={60} y1={620} x2={1130} y2={620} />          {/* 春华路 */}
        <line x1={770} y1={70} x2={770} y2={620} />           {/* central axis */}
        <line x1={300} y1={70} x2={300} y2={620} />
        <line x1={1030} y1={70} x2={1030} y2={430} />
        <line x1={140} y1={300} x2={1030} y2={300} />
      </g>
      <text x={120} y={58} fontSize={17} fontFamily="'JetBrains Mono', monospace" fill={MUTED} opacity={0.6}>丽水路</text>
      <text x={80} y={645} fontSize={17} fontFamily="'JetBrains Mono', monospace" fill={MUTED} opacity={0.6}>春华路</text>

      {/* buildings */}
      <Building x={180} y={110} w={200} h={140} label="荷园" />
      <Building x={340} y={210} w={150} h={95} label="信息大楼" major />
      <Building x={370} y={360} w={110} h={70} />
      <Building x={530} y={210} w={130} h={80} />
      <Building x={880} y={210} w={110} h={75} />
      <Building x={1150} y={120} w={130} h={90} />
      <Building x={880} y={440} w={115} h={70} label="海洋大楼" />
      <Building x={840} y={560} w={80} h={55} />
      <Building x={940} y={560} w={80} h={55} />
      <Building x={890} y={630} w={90} h={50} />
      <text x={920} y={622} fontSize={19} fontFamily="'JetBrains Mono', monospace" fill={INK} opacity={0.5}>学思楼</text>

      {/* campus lake */}
      <ellipse cx={620} cy={390} rx={115} ry={72} fill={WATER} transform="rotate(-8 620 390)" />
      <ellipse cx={620} cy={390} rx={80} ry={46} fill={WATER_CORE} transform="rotate(-8 620 390)" />
      <Tree x={505} y={330} /><Tree x={735} y={440} /><Tree x={760} y={330} r={9} /><Tree x={480} y={455} r={9} />

      {/* sports field */}
      <ellipse cx={231} cy={514} rx={92} ry={58} fill="#F0D9C8" stroke={CARDLINE} strokeWidth={2} />
      <ellipse cx={231} cy={514} rx={58} ry={30} fill="#DCE5D2" />
      <text x={231} y={600} textAnchor="middle" fontSize={19} fontFamily="'JetBrains Mono', monospace" fill={INK} opacity={0.5}>运动场</text>

      {/* Dasha River: south ribbon bending up the east side */}
      <path d="M -10 700 C 250 688 520 702 760 695 S 1150 655 1300 545 C 1330 510 1348 430 1352 340"
        fill="none" stroke={WATER} strokeWidth={36} strokeLinecap="round" />
      <path d="M -10 700 C 250 688 520 702 760 695 S 1150 655 1300 545 C 1330 510 1348 430 1352 340"
        fill="none" stroke={WATER_CORE} strokeWidth={14} strokeLinecap="round" />
      <text x={360} y={735} fontSize={20} letterSpacing={6} fontFamily="'Noto Serif SC', serif" fill={MUTED} opacity={0.7}>大沙河</text>
      <Tree x={200} y={640} /><Tree x={620} y={640} /><Tree x={1060} y={560} r={9} />

      {/* bridge where the central axis crosses the river */}
      <line x1={770} y1={668} x2={770} y2={718} stroke="#FAF8F4" strokeWidth={26} />
      <line x1={770} y1={668} x2={770} y2={718} stroke={CARDLINE} strokeWidth={2} />

      {/* 国际一期: southeast, past 北大 / 哈工大 (labels only, no footprints) */}
      <g>
        <path d="M 1050 660 C 1110 668 1180 668 1252 660" fill="none" stroke={VERMILION} strokeWidth={2.5} strokeDasharray="7 8" opacity={0.85} />
        <text x={1105} y={646} fontSize={16} fontFamily="'JetBrains Mono', monospace" fill={MUTED} opacity={0.55}>北大 · 哈工大</text>
        <circle cx={1268} cy={658} r={7} fill={VERMILION} />
        <text x={1252} y={690} fontSize={19} fontFamily="'JetBrains Mono', monospace" fill={INK} opacity={0.75}>国际一期</text>
      </g>

      {/* compass + scale */}
      <g transform="translate(1320, 120)">
        <circle r={22} fill="none" stroke={CARDLINE} strokeWidth={1.5} />
        <path d="M 0 -14 L 5 6 L 0 2 L -5 6 Z" fill={VERMILION} />
        <text y={-26} textAnchor="middle" fontSize={16} fontFamily="'JetBrains Mono', monospace" fill={MUTED}>N</text>
      </g>
      <g transform="translate(70, 720)">
        <line x1={0} y1={0} x2={130} y2={0} stroke={MUTED} strokeWidth={2} />
        <line x1={0} y1={-5} x2={0} y2={5} stroke={MUTED} strokeWidth={2} />
        <line x1={130} y1={-5} x2={130} y2={5} stroke={MUTED} strokeWidth={2} />
        <text x={65} y={22} textAnchor="middle" fontSize={15} fontFamily="'JetBrains Mono', monospace" fill={MUTED} opacity={0.7}>≈ 500 m</text>
      </g>
    </svg>
  )
}

interface CampusDioramaProps {
  cards: MemoryCard[]
  selected: ZoneId | null
  playingZone: ZoneId | null
  highlightZone: ZoneId | null
  onSelect: (zone: ZoneId) => void
  lang: 'zh' | 'en'
}

export default function CampusDiorama({ cards, selected, playingZone, highlightZone, onSelect, lang }: CampusDioramaProps) {
  return (
    <figure className="campus-diorama">
      <div className="campus-tableau">
        <EditorialCampusMap />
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
        {lang === 'zh'
          ? '依据清华大学深圳国际研究生院官方平面图手绘重绘，仅供探索记忆，非导航地图。照片来自 SIGS 官方图库。'
          : 'Hand-redrawn from the official SIGS campus plan (cview.sigs.tsinghua.edu.cn). For exploring memories, not navigation. Photos: Tsinghua SIGS official gallery.'}{' '}
        <a href="https://cview.sigs.tsinghua.edu.cn/zh-CN/panorama/KH6YN846B3/plan" target="_blank" rel="noreferrer">
          {lang === 'zh' ? '官方平面图' : 'Official plan'}
        </a>
      </figcaption>
    </figure>
  )
}
