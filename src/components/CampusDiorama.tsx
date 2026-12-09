import type { CSSProperties } from 'react'
import { zoneById, type MemoryCard, type ZoneId } from '../data/echoes'
import './campus-diorama.css'

/**
 * Watercolor field-journal campus map (AI-styled from the official SIGS plan,
 * user-selected variant). Geographic features are approximate — the caption
 * says 灵感源自官方平面图 (inspired by), not "based on".
 */
const CAMPUS_ANCHORS = [
  { zone: 'sports', x: 16, y: 64 },
  { zone: 'info', x: 53, y: 84 },
  { zone: 'dasha', x: 28, y: 92 },
  { zone: 'lychee', x: 22, y: 55 },
  { zone: 'hbuilding', x: 58, y: 62 },
  { zone: 'metro', x: 94, y: 75 },
  { zone: 'ducklake', x: 40, y: 56 },
  { zone: 'dorms', x: 90, y: 93, direction: 'southeast' },
  { zone: 'pkU', x: 96, y: 46, direction: 'east' },
  { zone: 'hit', x: 68, y: 92, direction: 'south' },
] as const

const MAP_LABELS = [
  { text: '荷园', x: 11, y: 18 },
  { text: '信息大楼', x: 28, y: 30 },
  { text: '学思楼', x: 48, y: 72 },
  { text: '海洋大楼', x: 66, y: 52 },
  { text: '大沙河', x: 13, y: 95 },
  { text: 'C栋', x: 38, y: 33 },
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
  return (
    <figure className="campus-diorama">
      <div className="campus-map">
        <div className="campus-tableau">
          <img src="/presets/campus-map.jpg" alt="" loading="lazy" />
          {MAP_LABELS.map(({ text, x, y }) => (
            <span key={text} className="map-label"
              style={{ '--anchor-x': `${x}%`, '--anchor-y': `${y}%` } as CSSProperties}>{text}</span>
          ))}
          {/* compass */}
          <svg className="map-compass" viewBox="0 0 40 46" aria-hidden="true">
            <circle cx={20} cy={24} r={15} fill="rgba(250,248,244,.75)" stroke="#E5E0D6" />
            <path d="M 20 12 L 24 30 L 20 26.5 L 16 30 Z" fill="#E05A2B" />
            <text x={20} y={9} textAnchor="middle" fontSize={10} fontFamily="'JetBrains Mono', monospace" fill="#6E6A61">N</text>
          </svg>
        </div>
        <div className="campus-anchors">
          {CAMPUS_ANCHORS.map((anchor) => {
            const { zone, x, y } = anchor
            const direction = 'direction' in anchor ? anchor.direction : undefined
            const place = zoneById(zone)
            const count = cards.filter((card) => card.zone === zone).length
            const label = lang === 'zh' ? place.cn : place.en
            return (
              <button key={zone} onClick={() => onSelect(zone)} aria-pressed={selected === zone}
                aria-label={lang === 'zh' ? `${label}，${count} 段记忆` : `${label}, ${count} ${count === 1 ? 'memory' : 'memories'}`}
                data-zone={zone} data-direction={direction} data-lit={count > 0} data-sounding={playingZone === zone}
                className={`campus-anchor ${highlightZone === zone ? 'new-memory-light' : ''}`}
                style={{ '--anchor-x': `${x}%`, '--anchor-y': `${y}%` } as CSSProperties}>
                <span>{label}</span>
                <span className="campus-count">{count}</span>
                {direction && (
                  <svg className="campus-chevron" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                    <path d="m4 2 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            )
          })}
        </div>
      </div>
      <figcaption>
        {lang === 'zh'
          ? '灵感源自清华大学深圳国际研究生院官方平面图的手绘重绘，仅供探索记忆，非导航地图。照片来自 SIGS 官方图库。'
          : 'A hand-painted reinterpretation inspired by the official SIGS campus plan (cview.sigs.tsinghua.edu.cn). For exploring memories, not navigation. Photos: Tsinghua SIGS official gallery.'}{' '}
        <a href="https://cview.sigs.tsinghua.edu.cn/zh-CN/panorama/KH6YN846B3/plan" target="_blank" rel="noreferrer">
          {lang === 'zh' ? '官方平面图' : 'Official plan'}
        </a>
      </figcaption>
    </figure>
  )
}
