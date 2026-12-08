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
