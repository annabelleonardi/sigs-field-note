import type { CSSProperties } from 'react'
import { zoneById, type MemoryCard, type ZoneId } from '../data/echoes'
import { JourneyMemoryCards } from './JourneyMemoryCards'
import './campus-diorama.css'

/**
 * Watercolor field-journal campus map (AI-styled from the official SIGS plan,
 * user-selected variant). Geographic features are approximate — the caption
 * says 灵感源自官方平面图 (inspired by), not "based on".
 * Anchor chips sit on: sports track ellipse, the central-axis road to the
 * gate, and the south-west riverbank. Labels are our own typography.
 */
export const CAMPUS_ANCHORS = [
  { zone: 'sports', x: 16, y: 64 },
  { zone: 'info', x: 53, y: 84 },
  { zone: 'dasha', x: 28, y: 92 },
] as const

const MAP_LABELS = [
  { text: '荷园', x: 11, y: 18 },
  { text: '信息大楼', x: 28, y: 30 },
  { text: '学思楼', x: 48, y: 72 },
  { text: '海洋大楼', x: 66, y: 52 },
  { text: '大沙河', x: 13, y: 95 },
] as const

interface CampusDioramaProps {
  cards: MemoryCard[]
  selected: ZoneId | null
  journeyCards: MemoryCard[]
  activeChapter: MemoryCard | null
  highlightZone: ZoneId | null
  onSelect: (zone: ZoneId) => void
  lang: 'zh' | 'en'
}

export default function CampusDiorama({ cards, selected, journeyCards, activeChapter, highlightZone, onSelect, lang }: CampusDioramaProps) {
  return (
    <figure className="campus-diorama">
      <div className="campus-tableau">
        <img src="/presets/campus-map.jpg" alt="" loading="lazy" />
        {MAP_LABELS.map(({ text, x, y }) => (
          <span key={text} className="map-label" style={{ '--anchor-x': `${x}%`, '--anchor-y': `${y}%` } as CSSProperties}>{text}</span>
        ))}
        {/* 国际一期: southeast, past 北大 / 哈工大 — dashed vermilion path, labels only */}
        <svg className="map-overlay" viewBox="0 0 100 56.25" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 68 44 C 75 47.5, 82 49.5, 89 50.5" fill="none" stroke="#E05A2B" strokeWidth={0.45} strokeDasharray="1.6 1.9" opacity={0.9} vectorEffect="non-scaling-stroke" />
          <circle cx={91} cy={50.8} r={0.9} fill="#E05A2B" />
        </svg>
        <span className="map-label map-label-muted" style={{ '--anchor-x': '75%', '--anchor-y': '76%' } as CSSProperties}>北大 · 哈工大</span>
        <span className="map-label map-label-ink" style={{ '--anchor-x': '91%', '--anchor-y': '94%' } as CSSProperties}>国际一期</span>
        {/* compass */}
        <svg className="map-compass" viewBox="0 0 40 46" aria-hidden="true">
          <circle cx={20} cy={24} r={15} fill="rgba(250,248,244,.75)" stroke="#E5E0D6" />
          <path d="M 20 12 L 24 30 L 20 26.5 L 16 30 Z" fill="#E05A2B" />
          <text x={20} y={9} textAnchor="middle" fontSize={10} fontFamily="'JetBrains Mono', monospace" fill="#6E6A61">N</text>
        </svg>
        {CAMPUS_ANCHORS.map(({ zone, x, y }) => {
          const place = zoneById(zone)
          const count = cards.filter((card) => card.zone === zone).length
          const label = lang === 'zh' ? place.cn : place.en
          return (
            <button key={zone} onClick={() => onSelect(zone)} aria-pressed={selected === zone}
              aria-label={lang === 'zh' ? `${label}，${count} 段记忆` : `${label}, ${count} ${count === 1 ? 'memory' : 'memories'}`}
              data-lit={count > 0} data-sounding={activeChapter?.zone === zone}
              className={`campus-anchor ${highlightZone === zone ? 'new-memory-light' : ''}`}
              style={{ '--anchor-x': `${x}%`, '--anchor-y': `${y}%` } as CSSProperties}>
              <span>{label}</span><span className="campus-count">{count}</span>
            </button>
          )
        })}
        {CAMPUS_ANCHORS.map(({ zone, x, y }) => (
          <JourneyMemoryCards key={zone} cards={journeyCards.filter((card) => card.zone === zone)}
            activeChapter={activeChapter} lang={lang} className="journey-memory-map"
            style={{ '--anchor-x': `${x}%`, '--anchor-y': `${y}%` } as CSSProperties} />
        ))}
        <JourneyMemoryCards cards={journeyCards.filter((card) => !CAMPUS_ANCHORS.some(({ zone }) => zone === card.zone))}
          activeChapter={activeChapter} lang={lang} className="journey-memory-fallback" />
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
