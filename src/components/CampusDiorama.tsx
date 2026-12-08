import type { CSSProperties } from 'react'
import { zoneById, type MemoryCard, type ZoneId } from '../data/echoes'
import './campus-diorama.css'

/**
 * Interactive anchors sit on the OFFICIAL SIGS campus plan
 * (public/presets/campus-plan.jpg, cropped from cview.sigs.tsinghua.edu.cn),
 * at their true geographic positions:
 *  - sports field: west side (running track ellipse)
 *  - main gate 学院正门: bottom-center axis toward 春华路
 *  - Dasha River: riverside path along the southern waterway
 */
export const CAMPUS_ANCHORS = [
  { zone: 'sports', x: 16.5, y: 69 },
  { zone: 'info', x: 55, y: 86 },
  { zone: 'dasha', x: 35, y: 91 },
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
      <div className="campus-tableau">
        <img src="/presets/campus-plan.jpg" alt="" loading="lazy" />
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
          ? '依据清华大学深圳国际研究生院官方平面图绘制，仅供探索记忆，非导航地图。照片来自 SIGS 官方图库。'
          : 'Based on the official SIGS campus plan (cview.sigs.tsinghua.edu.cn). For exploring memories, not navigation. Photos: Tsinghua SIGS official gallery.'}{' '}
        <a href="https://cview.sigs.tsinghua.edu.cn/zh-CN/panorama/KH6YN846B3/plan" target="_blank" rel="noreferrer">
          {lang === 'zh' ? '官方平面图' : 'Official plan'}
        </a>
      </figcaption>
    </figure>
  )
}
