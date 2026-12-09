import type { CSSProperties } from 'react'
import { zoneById, type MemoryCard } from '../data/echoes'

interface Props {
  cards: MemoryCard[]
  activeChapter: MemoryCard | null
  lang: 'zh' | 'en'
  className: string
  style?: CSSProperties
}

export function JourneyMemoryCards({ cards, activeChapter, lang, className, style }: Props) {
  if (!cards.length) return null
  return (
    <span className={`journey-memory ${className}`} style={style}>
      {cards.map((card) => {
        const active = card === activeChapter
        const zone = zoneById(card.zone)
        const date = new Date(card.createdAt)
        return (
          <span key={card.id} className="journey-memory-card paper-grain" data-active={active} aria-hidden={!active}>
            <strong>{card.note || (lang === 'zh' ? '清深的一刻' : 'A moment at SIGS')}</strong>
            <small>{lang === 'zh' ? zone.cn : zone.en} · <time dateTime={date.toISOString()}>{date.toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-GB')}</time></small>
          </span>
        )
      })}
    </span>
  )
}
