/* ------------------------------------------------------------------ types */

export type ParticleStyle = 'ai' | 'design' | 'marine' | 'materials' | 'env' | 'bio' | 'habitat' | 'global'
export type MajorId = ParticleStyle | 'systems' | 'management' | 'other'
export type ZoneId = 'dasha' | 'info' | 'lychee' | 'dorms' | 'sports' | 'hbuilding' | 'metro' | 'pkU' | 'hit' | 'ducklake'
export type VibeId = 'focus' | 'chill' | 'spark' | 'homesick'

export interface MajorDef {
  id: MajorId
  particles: ParticleStyle
  cn: string
  en: string
  physicsCN: string
  physicsEN: string
  timbreCN: string
  timbreEN: string
}

export interface ZoneDef {
  id: ZoneId
  cn: string
  en: string
  mapX: number
  mapY: number
}

export interface VibeDef {
  id: VibeId
  cn: string
  en: string
}

export interface MemoryCard {
  id: string
  createdAt: number
  zone: ZoneId
  major: MajorId
  vibe: VibeId
  note: string
  hometown: string
  photoSrc: string // full dataURL / objectURL (session); thumb persisted
  thumb: string // small same-origin jpeg dataURL for archive + re-export
  palette: string[]
  scaleName: string
  bpm: number
  warmth: number
  seed: number
  ambient: number // measured energy or legacy fallback
  atmospheres?: Array<'mist' | 'golden' | 'rain'>
  legacyPreview?: boolean
  ambientRecorded?: boolean // older archives cannot distinguish measurements from fallback
}

export interface EchoPin {
  id: string
  name: string
  hometown: string
  major: MajorId
  zone: ZoneId
  note: string
  culturalCN: string
  culturalEN: string
  palette: string[]
  scaleName: string
  bpm: number
  thumb?: string
  createdAt: number
  user?: boolean
}

/* ------------------------------------------------------------- definitions */

// Creative sound families informed by the SIGS graduate admissions catalog.
export const MAJORS: MajorDef[] = [
  { id: 'ai', particles: 'ai', cn: '人工智能、计算与数据', en: 'AI, Computing & Data', physicsCN: '发光节点晶格', physicsEN: 'Luminous nodes', timbreCN: '钢片琴 · 清亮分句', timbreEN: 'Celesta · bright phrases' },
  { id: 'design', particles: 'design', cn: '设计与创意媒体', en: 'Design & Creative Media', physicsCN: '画意光带', physicsEN: 'Painterly ribbons', timbreCN: '钢琴 · 流动旋律', timbreEN: 'Piano · flowing melody' },
  { id: 'systems', particles: 'ai', cn: '电子与智能制造', en: 'Electronics & Intelligent Manufacturing', physicsCN: '发光节点晶格', physicsEN: 'Luminous nodes', timbreCN: '马林巴 · 切分节奏', timbreEN: 'Marimba · syncopated accents' },
  { id: 'materials', particles: 'materials', cn: '材料与化工', en: 'Materials & Chemical Engineering', physicsCN: '棱镜晶体碎屑', physicsEN: 'Crystalline shards', timbreCN: '马林巴 · 低音短句', timbreEN: 'Marimba · low-register figures' },
  { id: 'marine', particles: 'marine', cn: '海洋科学与技术', en: 'Ocean Science & Technology', physicsCN: '同心水波焦散', physicsEN: 'Concentric ripples', timbreCN: '颤音琴 · 舒展回声', timbreEN: 'Vibraphone · spaced echoes' },
  { id: 'env', particles: 'env', cn: '环境与能源', en: 'Environment & Energy', physicsCN: '漂浮苔绿孢子', physicsEN: 'Drifting spores', timbreCN: '钢琴 · 轻柔低音', timbreEN: 'Piano · soft lower register' },
  { id: 'bio', particles: 'bio', cn: '生物医学与生命科学', en: 'Biomedical & Life Sciences', physicsCN: '柔脉细胞光球', physicsEN: 'Pulsing cell orbs', timbreCN: '颤音琴 · 成对音符', timbreEN: 'Vibraphone · paired notes' },
  { id: 'habitat', particles: 'habitat', cn: '建筑与未来人居', en: 'Architecture & Future Habitat', physicsCN: '线框楼宇升起', physicsEN: 'Rising wireframes', timbreCN: '尼龙弦吉他 · 开放音程', timbreEN: 'Nylon guitar · open intervals' },
  { id: 'management', particles: 'habitat', cn: '管理、金融与物流', en: 'Management, Finance & Logistics', physicsCN: '线框楼宇升起', physicsEN: 'Rising wireframes', timbreCN: '钢琴 · 稳定节拍', timbreEN: 'Piano · grounded pulse' },
  { id: 'other', particles: 'global', cn: '跨学科与其他', en: 'Interdisciplinary / Other', physicsCN: '漂流金灯花瓣', physicsEN: 'Drifting lantern motes', timbreCN: '尼龙弦吉他 · 留白短句', timbreEN: 'Nylon guitar · sparse responses' },
]

const LEGACY_GLOBAL: MajorDef = { ...MAJORS[9], id: 'global' }

export function scaleLabel(id: string): string {
  return ({ Dmaj9: 'D major', G6: 'G major', Fmaj7: 'F major', Cmaj9: 'C major', Amin11: 'A modal', Pelog: 'Pelog-inspired' } as Record<string, string>)[id] ?? id
}

export const VIBES: VibeDef[] = [
  { id: 'focus', cn: '专注破题', en: 'Deep Focus' },
  { id: 'chill', cn: '放空解压', en: 'Decompress' },
  { id: 'spark', cn: '灵感迸发', en: 'Spark' },
  { id: 'homesick', cn: '想念家乡', en: 'Missing Home' },
]

export function arrangementTempo(baseBpm: number, vibe: VibeId): number {
  const factor = { focus: 1, chill: 0.91, spark: 1.07, homesick: 0.86 }[vibe] ?? 1
  return Math.round(baseBpm * factor)
}

export const ZONES: ZoneDef[] = [
  { id: 'dasha', cn: '大沙河畔', en: 'Dasha River', mapX: 74, mapY: 168 },
  { id: 'info', cn: '学院正门', en: 'Main Gate', mapX: 208, mapY: 96 },
  { id: 'lychee', cn: '荔枝林道', en: 'Lychee Grove', mapX: 92, mapY: 330 },
  { id: 'dorms', cn: '国际一期', en: 'Intl. Dorms', mapX: 322, mapY: 84 },
  { id: 'sports', cn: '运动场', en: 'Sports Field', mapX: 306, mapY: 418 },
  { id: 'hbuilding', cn: 'H 楼', en: 'H-Building', mapX: 262, mapY: 238 },
  { id: 'metro', cn: '大学城站', en: 'Univ. Town Metro', mapX: 122, mapY: 462 },
  { id: 'ducklake', cn: '鸭子湖', en: 'Duck Lake', mapX: 292, mapY: 312 },
  // External neighbors in University Town.
  { id: 'pkU', cn: '北大', en: 'PKU', mapX: 346, mapY: 210 },
  { id: 'hit', cn: '哈工大', en: 'HIT', mapX: 245, mapY: 460 },
]

export const zoneById = (id: ZoneId): ZoneDef => ZONES.find((z) => z.id === id) ?? ZONES[0]
export const majorById = (id: MajorId): MajorDef => id === 'global' ? LEGACY_GLOBAL : MAJORS.find((m) => m.id === id) ?? MAJORS[0]
export const vibeById = (id: VibeId): VibeDef => VIBES.find((v) => v.id === id) ?? VIBES[0]

/* --------------------------------------------------- 10 seed echo pins */

export const SEED_ECHOES: EchoPin[] = [
  {
    id: 'seed-1', name: '示例 01', hometown: '', major: 'ai', zone: 'dasha',
    note: '晨光在水面慢慢散开，黑天鹅从倒影里游过。',
    culturalCN: '晨光在水面慢慢散开，黑天鹅从倒影里游过。',
    culturalEN: 'Morning light unwinds on the river as a black swan crosses its reflection.',
    palette: ['#F3C98B', '#8FB6C9', '#5C88A3'], scaleName: 'Dmaj9', bpm: 76, createdAt: 1735600000000,
  },
  {
    id: 'seed-2', name: '示例 02', hometown: '', major: 'marine', zone: 'dasha',
    note: '风过河面，细小的波纹一圈一圈走远。',
    culturalCN: '风过河面，细小的波纹一圈一圈走远。',
    culturalEN: 'A breeze sends small ripples across the river.',
    palette: ['#7FB3D5', '#3E6E8E', '#D9EAF2'], scaleName: 'Cmaj9', bpm: 68, createdAt: 1735600800000,
  },
  {
    id: 'seed-3', name: '示例 03', hometown: '', major: 'materials', zone: 'lychee',
    note: '荔枝树的影子落在小径上，随晚风轻轻移动。',
    culturalCN: '荔枝树的影子落在小径上，随晚风轻轻移动。',
    culturalEN: 'Lychee-leaf shadows drift across the path in the evening breeze.',
    palette: ['#BFE0BC', '#F6E3B0', '#8FBE8F'], scaleName: 'G6', bpm: 72, createdAt: 1735601600000,
  },
  {
    id: 'seed-4', name: '示例 04', hometown: '', major: 'ai', zone: 'info',
    note: '夜色里的窗格排列成一行，只有一扇窗留着暖光。',
    culturalCN: '夜色里的窗格排列成一行，只有一扇窗留着暖光。',
    culturalEN: 'In a row of dark windows, a single pane holds warm light.',
    palette: ['#F0B25C', '#2A3852', '#7A93B8'], scaleName: 'Fmaj7', bpm: 78, createdAt: 1735602400000,
  },
  {
    id: 'seed-5', name: '示例 05', hometown: '', major: 'habitat', zone: 'info',
    note: '从路口回望，楼里的灯渐渐融进了夜色。',
    culturalCN: '从路口回望，楼里的灯渐渐融进了夜色。',
    culturalEN: 'From the corner, the building lights seem to dissolve into the night.',
    palette: ['#C8C4BA', '#4A5568', '#E05A2B'], scaleName: 'Amin11', bpm: 84, createdAt: 1735603200000,
  },
  {
    id: 'seed-6', name: '示例 06', hometown: '', major: 'global', zone: 'dorms',
    note: '天台的晚风很轻，天边还剩一线橙色。',
    culturalCN: '天台的晚风很轻，天边还剩一线橙色。',
    culturalEN: 'A light breeze crosses the rooftop under the last strip of orange sky.',
    palette: ['#FFD9A0', '#E05A2B', '#5A4C7D'], scaleName: 'Pelog', bpm: 70, createdAt: 1735604000000,
  },
  {
    id: 'seed-7', name: '示例 07', hometown: '', major: 'design', zone: 'lychee',
    note: '碎光穿过荔枝叶，沿着脚下的小路跳动。',
    culturalCN: '碎光穿过荔枝叶，沿着脚下的小路跳动。',
    culturalEN: 'Sunlight slips through the lychee leaves and flickers across the path.',
    palette: ['#DFF0DC', '#E8B84B', '#6E8F5E'], scaleName: 'G6', bpm: 66, createdAt: 1735604800000,
  },
  {
    id: 'seed-8', name: '示例 08', hometown: '', major: 'env', zone: 'sports',
    note: '跑道尽头亮着灯，脚步和呼吸渐渐同拍。',
    culturalCN: '跑道尽头亮着灯，脚步和呼吸渐渐同拍。',
    culturalEN: 'Under the track lights, footsteps and breath settle into the same rhythm.',
    palette: ['#A8C6E0', '#E05A2B', '#3E4C5E'], scaleName: 'Cmaj9', bpm: 88, createdAt: 1735605600000,
  },
  {
    id: 'seed-9', name: '示例 09', hometown: '', major: 'global', zone: 'hbuilding',
    note: '走过 H 楼，远处的天光在玻璃上留了一会儿。',
    culturalCN: '走过 H 楼，远处的天光在玻璃上留了一会儿。',
    culturalEN: 'Passing H Building, the last of the daylight lingers in its windows.',
    palette: ['#5A4C7D', '#E8B84B', '#2A3852'], scaleName: 'Pelog', bpm: 74, createdAt: 1735606400000,
  },
  {
    id: 'seed-10', name: '示例 10', hometown: '', major: 'bio', zone: 'dorms',
    note: '宿舍走廊的灯亮了，傍晚像被折进一页纸里。',
    culturalCN: '宿舍走廊的灯亮了，傍晚像被折进一页纸里。',
    culturalEN: 'The dorm corridor lights come on, folding the evening into a page.',
    palette: ['#F6E3B0', '#E05A2B', '#8FBE8F'], scaleName: 'Fmaj7', bpm: 70, createdAt: 1735607200000,
  },
]

/* ------------------------------------------------------------ persistence */

const STORAGE_KEY = 'sigs_fieldnote_archive_v1'

interface ArchiveStore {
  cards: MemoryCard[]
  pins: EchoPin[]
}

export function loadArchive(): ArchiveStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { cards: [], pins: [] }
    const parsed = JSON.parse(raw) as Partial<ArchiveStore>
    return { cards: Array.isArray(parsed.cards) ? parsed.cards : [], pins: Array.isArray(parsed.pins) ? parsed.pins : [] }
  } catch {
    return { cards: [], pins: [] }
  }
}

export type SaveResult = 'saved' | 'thumbnails' | 'failed'

export function saveArchive(cards: MemoryCard[], pins: EchoPin[]): SaveResult {
  const write = (memories: MemoryCard[]) =>
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ cards: memories, pins }))
  try {
    write(cards.map((card) => card.photoSrc?.startsWith('blob:') ? { ...card, photoSrc: card.thumb } : card))
    return 'saved'
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'QuotaExceededError')) return 'failed'
    try {
      // A quota retry can reduce image detail, but must keep every saved diary entry.
      write(cards.map((card) => ({ ...card, photoSrc: card.thumb })))
      return 'thumbnails'
    } catch {
      return 'failed'
    }
  }
}
