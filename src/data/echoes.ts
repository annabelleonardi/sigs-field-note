/* ------------------------------------------------------------------ types */

export type MajorId = 'ai' | 'design' | 'marine' | 'materials' | 'env' | 'bio' | 'habitat' | 'global'
export type ZoneId = 'dasha' | 'info' | 'lychee' | 'dorms' | 'sports' | 'hbuilding' | 'metro'
export type VibeId = 'focus' | 'chill' | 'spark' | 'homesick'

export interface MajorDef {
  id: MajorId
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

/* Official major/project names, verbatim from the SIGS admissions catalog
   (sigs.tsinghua.edu.cn, 2027 international + domestic admissions):
   数据科学和信息技术 / 互动媒体设计与技术 / 海洋技术与工程 / 材料与化工 /
   环境科学与新能源技术 / 生物医学工程 / 未来人居项目. */
export const MAJORS: MajorDef[] = [
  { id: 'ai', cn: '数据科学和信息技术', en: 'Data Science & Info. Tech.', physicsCN: '发光矢量节点晶格', physicsEN: 'Glowing vector-lattice nodes', timbreCN: '水晶 FM 钟', timbreEN: 'Crystalline FM bells' },
  { id: 'design', cn: '互动媒体设计与技术', en: 'Interactive Media & Tech.', physicsCN: '画意光带', physicsEN: 'Painterly light ribbons', timbreCN: '暖电钢琴和弦', timbreEN: 'Warm electric-piano chords' },
  { id: 'marine', cn: '海洋技术与工程', en: 'Ocean Tech. & Engineering', physicsCN: '同心水波焦散', physicsEN: 'Concentric water caustics', timbreCN: '深海暖垫·水滴钟', timbreEN: 'Deep warm sub-pad & droplet chimes' },
  { id: 'materials', cn: '材料与化工', en: 'Materials & Chemical Eng.', physicsCN: '棱镜晶体碎屑', physicsEN: 'Crystalline prism shards', timbreCN: '马林巴·木琴泛音', timbreEN: 'Marimba / woodblock overtones' },
  { id: 'env', cn: '环境科学与新能源技术', en: 'Environment & New Energy Tech.', physicsCN: '漂浮苔绿孢子', physicsEN: 'Drifting moss-green spores', timbreCN: '呼吸正弦涌流', timbreEN: 'Breathy sine swell' },
  { id: 'bio', cn: '生物医学工程', en: 'Biomedical Engineering', physicsCN: '柔脉细胞光球', physicsEN: 'Pulsing cell orbs', timbreCN: '双音玻璃轻叩', timbreEN: 'Two-tone glass tap' },
  { id: 'habitat', cn: '未来人居项目', en: 'Future Habitat', physicsCN: '线框楼宇升起', physicsEN: 'Wireframe building outlines', timbreCN: '温暖拨弦双音', timbreEN: 'Warm plucked dyad' },
  { id: 'global', cn: '国际交流生', en: 'International Exchange', physicsCN: '漂流金灯花瓣', physicsEN: 'Drifting golden lantern motes', timbreCN: '佩洛五声拨弦', timbreEN: 'Pelog pentatonic plucks' },
]

export const VIBES: VibeDef[] = [
  { id: 'focus', cn: '专注破题', en: 'Deep Focus' },
  { id: 'chill', cn: '放空解压', en: 'Decompress' },
  { id: 'spark', cn: '灵感迸发', en: 'Spark' },
  { id: 'homesick', cn: '想念家乡', en: 'Missing Home' },
]

export const ZONES: ZoneDef[] = [
  { id: 'dasha', cn: '大沙河畔', en: 'Dasha River', mapX: 74, mapY: 168 },
  { id: 'info', cn: '信息大楼', en: 'Info Building', mapX: 208, mapY: 96 },
  { id: 'lychee', cn: '荔枝林道', en: 'Lychee Grove', mapX: 92, mapY: 330 },
  { id: 'dorms', cn: '国际一期', en: 'Intl. Dorms', mapX: 322, mapY: 84 },
  { id: 'sports', cn: '运动场', en: 'Sports Field', mapX: 306, mapY: 418 },
  { id: 'hbuilding', cn: 'H 楼', en: 'H-Building', mapX: 262, mapY: 238 },
  { id: 'metro', cn: '大学城站', en: 'Univ. Town Metro', mapX: 122, mapY: 462 },
]

export const zoneById = (id: ZoneId): ZoneDef => ZONES.find((z) => z.id === id) ?? ZONES[0]
export const majorById = (id: MajorId): MajorDef => MAJORS.find((m) => m.id === id) ?? MAJORS[0]
export const vibeById = (id: VibeId): VibeDef => VIBES.find((v) => v.id === id) ?? VIBES[0]

/* --------------------------------------------------- 10 seed echo pins */

export const SEED_ECHOES: EchoPin[] = [
  {
    id: 'seed-1', name: '林雨薇', hometown: 'Jakarta · 雅加达', major: 'ai', zone: 'dasha',
    note: '凌晨两点在信息大楼调通了第一个模型，回宿舍路上黑天鹅还没睡。',
    culturalCN: '雅加达的雨季和大沙河的晨雾一样准时——她把热带季风的耐心带进了梯度下降：模型不收敛时，就像等一场季风，来了就倾盆。',
    culturalEN: 'Jakarta\'s monsoon taught her patience for gradient descent: when the model refuses to converge, wait like a monsoon — then pour.',
    palette: ['#F3C98B', '#8FB6C9', '#5C88A3'], scaleName: 'Dmaj9', bpm: 76, createdAt: 1735600000000,
  },
  {
    id: 'seed-2', name: '陈海蓝', hometown: 'Qingdao · 青岛', major: 'marine', zone: 'dasha',
    note: '把大沙河的浮标数据跑成第一篇双碳论文，河风有海风的味道。',
    culturalCN: '青岛人看水只看潮汐表，她却教会了大沙河的浮标说胶东话——每一次采样都像赶海，潮落才有收获。',
    culturalEN: 'A Qingdao native reads water like a tide table; she taught Dasha River\'s buoys to speak Jiaodong — every sample a beach-combing at low tide.',
    palette: ['#7FB3D5', '#3E6E8E', '#D9EAF2'], scaleName: 'Cmaj9', bpm: 68, createdAt: 1735600800000,
  },
  {
    id: 'seed-3', name: '苏跹', hometown: 'Chengdu · 成都', major: 'materials', zone: 'lychee',
    note: '读完那篇 Nature 的塑性固态电解质界面论文，荔枝林道的晚风都是甜的。',
    culturalCN: '康飞宇、贺艳兵团队 2025 年 10 月在《自然》发表塑性固态电解质界面研究，让固态电池在零下三十度也能循环——成都人对"巴适"的执念被她带进了实验室：界面要外柔内刚，人生也是。',
    culturalEN: 'In Oct 2025, SIGS\'s Kang & He teams published the ductile solid-electrolyte interphase in Nature — a battery that cycles at −30 °C. Her Chengdu takeaway: interfaces should be soft outside, firm inside. So should people.',
    palette: ['#BFE0BC', '#F6E3B0', '#8FBE8F'], scaleName: 'G6', bpm: 72, createdAt: 1735601600000,
  },
  {
    id: 'seed-4', name: '邝嘉欣', hometown: 'Hong Kong · 香港', major: 'ai', zone: 'info',
    note: '在信息大楼 3F 把 FinTech 模型量化到 4-bit，窗外凌晨一点的深圳湾像维港。',
    culturalCN: '从维港到深圳湾，她发现两座城市的灯都在为凌晨的键盘亮着——港式茶餐厅的"走冰"变成了她的代码注释：no ice, no bloat.',
    culturalEN: 'From Victoria Harbour to Shenzhen Bay, both skylines glow for 1 a.m. keyboards — her cha chaan teng "no ice" became code review slang: no ice, no bloat.',
    palette: ['#F0B25C', '#2A3852', '#7A93B8'], scaleName: 'Fmaj7', bpm: 78, createdAt: 1735602400000,
  },
  {
    id: 'seed-5', name: 'Hans Müller', hometown: 'Munich · 慕尼黑', major: 'habitat', zone: 'info',
    note: '机器人所的机械臂半夜还在跑标定，德国式严谨遇上了深圳速度。',
    culturalCN: '慕尼黑工大的实验记录本遇上深圳的迭代节奏，他学会了一句中文："先跑起来再说"——德语里没有对应词，他说这是深圳最大的发明。',
    culturalEN: 'TUM rigor met Shenzhen velocity; he learned a phrase with no German equivalent — "let it run first" — calling it Shenzhen\'s greatest invention.',
    palette: ['#C8C4BA', '#4A5568', '#E05A2B'], scaleName: 'Amin11', bpm: 84, createdAt: 1735603200000,
  },
  {
    id: 'seed-6', name: 'Ayu Lestari', hometown: 'Bandung · 万隆', major: 'global', zone: 'dorms',
    note: '黄昏天台上和室友合奏加美兰，把万隆的晚风录进了明信片。',
    culturalCN: '万隆的加美兰音阶在 Skema 校区找到了回声：她把 Pelog 的五个音挂在天台上，风一吹就是爪哇海到深圳湾的距离。',
    culturalEN: 'Gamelan from Bandung found its echo on the rooftop: five Pelog tones hung in the wind, spanning Java Sea to Shenzhen Bay.',
    palette: ['#FFD9A0', '#E05A2B', '#5A4C7D'], scaleName: 'Pelog', bpm: 70, createdAt: 1735604000000,
  },
  {
    id: 'seed-7', name: '王晚舟', hometown: "Xi'an · 西安", major: 'design', zone: 'lychee',
    note: 'IMDT 毕业展的装置在荔枝林里试影：观众踩过落叶，光跟着呼吸。',
    culturalCN: '互动媒体设计与技术（IMDT）的毕业展上，她的作品把荔枝林的影子投进展厅——碑林教会她横平竖直，深圳教会她：观众的一步，就是作品的一帧。',
    culturalEN: 'At the IMDT grad show, her installation carried the lychee grove\'s shadows indoors — stone steles taught her straight strokes; Shenzhen taught her that an audience step is a frame.',
    palette: ['#DFF0DC', '#E8B84B', '#6E8F5E'], scaleName: 'G6', bpm: 66, createdAt: 1735604800000,
  },
  {
    id: 'seed-8', name: '杜若飞', hometown: 'Harbin · 哈尔滨', major: 'env', zone: 'sports',
    note: '晚上十点绕运动场跑八圈，冰城的孩子在深圳学怎么流汗。',
    culturalCN: '哈尔滨的冬天让"户外"成了一种勇气，他在运动场把松花江的冰面呼吸法教给了跑团：呼气要像呵出白雾一样长。',
    culturalEN: 'Harbin winters made "outdoors" a courage; on the track he taught the running club Songhua River breathing — exhale long, like breath fog in the cold.',
    palette: ['#A8C6E0', '#E05A2B', '#3E4C5E'], scaleName: 'Cmaj9', bpm: 88, createdAt: 1735605600000,
  },
  {
    id: 'seed-9', name: 'Fikri Rahman', hometown: 'Kuala Lumpur · 吉隆坡', major: 'global', zone: 'hbuilding',
    note: 'H 楼顶的夜风里背雅思单词，双子塔的孩子说清华的月亮更圆。',
    culturalCN: '吉隆坡双子塔下长大的他，把 H 楼顶当作了第三座塔：上方的星空是 Kuala Lumpur 和 Shenzhen 共同的母语。',
    culturalEN: 'Raised under the Petronas Towers, he claimed the H-Building rooftop as a third tower — the stars above are KL and Shenzhen\'s shared mother tongue.',
    palette: ['#5A4C7D', '#E8B84B', '#2A3852'], scaleName: 'Pelog', bpm: 74, createdAt: 1735606400000,
  },
  {
    id: 'seed-10', name: '李思远', hometown: 'Kunming · 昆明', major: 'bio', zone: 'dorms',
    note: '国际一期的走廊灯是暖的，像昆明四季如春的下午，给心电贴片收数据到忘记时间。',
    culturalCN: '昆明人说自己的城市没有冬天，他说传感器也该这样：像春天一样稳定地陪伴，把每一次心跳都收进春天的记录里。',
    culturalEN: 'Kunming claims no winter; he says sensors shouldn\'t have one either — steady like spring, recording every heartbeat into spring\'s own lab notebook.',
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

export function saveArchive(cards: MemoryCard[], pins: EchoPin[]): void {
  const write = (slimCards: MemoryCard[]) =>
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ cards: slimCards, pins }))
  // blob/object URLs are session-scoped and revocable — swap them for thumbs;
  // data URLs (presets, FileReader uploads) stay full-res so archive PNG
  // re-downloads render sharp
  const slim = (c: MemoryCard): MemoryCard =>
    c.photoSrc.startsWith('blob:') ? { ...c, photoSrc: c.thumb } : c
  try {
    write(cards.map(slim))
  } catch (error) {
    // Only quota errors can be recovered by storing thumbnails for the newest 20 cards.
    if (!(error instanceof DOMException && error.name === 'QuotaExceededError')) return
    try {
      write(cards.slice(0, 20).map((c) => ({ ...c, photoSrc: c.thumb })))
    } catch {
      /* storage unavailable — keep session data in memory */
    }
  }
}
