import { PRESETS } from '../utils/presets'
import { zoneById, type MemoryCard, type ZoneId } from '../data/echoes'
import { JourneyMemoryCards } from './JourneyMemoryCards'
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

export function PalaceStudy({ study, cards, selected, journeyCards, activeChapter, highlightZone, onSelect, lang }: {
  study: Study; cards: MemoryCard[]; selected: ZoneId | null; journeyCards: MemoryCard[]; activeChapter: MemoryCard | null; highlightZone: ZoneId | null
  onSelect: (zone: ZoneId) => void; lang: 'zh' | 'en'
}) {
  return (
    <section className={`palace-study palace-study--${study}`} aria-label={lang === 'zh' ? '记忆空间研究' : 'Memory world study'}>
      {study === 'diorama' && <div className="diorama-table" aria-hidden="true" />}
      {PRESETS.map((preset) => {
        const entries = cards.filter((item) => item.zone === preset.zone)
        const zone = zoneById(preset.zone)
        const label = lang === 'zh' ? zone.cn : zone.en
        const active = activeChapter?.zone === zone.id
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
            <JourneyMemoryCards cards={journeyCards.filter((card) => card.zone === zone.id)}
              activeChapter={activeChapter} lang={lang} className="journey-memory-study" />
          </button>
        )
      })}
      <JourneyMemoryCards cards={journeyCards.filter((card) => !PRESETS.some((preset) => preset.zone === card.zone))}
        activeChapter={activeChapter} lang={lang} className="journey-memory-fallback" />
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
