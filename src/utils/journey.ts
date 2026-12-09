import type { MajorId, MemoryCard } from '../data/echoes'

export interface JourneyNote {
  beat: number
  midi: number
  velocity: number
  voice: MajorId | 'backing'
}

export interface JourneyPlan {
  chapters: MemoryCard[]
  tempo: number
  beatsPerChapter: number
  notes: JourneyNote[]
}

const HARMONY = [[50, 57, 61, 66], [47, 54, 57, 62], [43, 50, 57, 66], [45, 52, 59, 64]]
const ENDING = [50, 57, 62, 66]
const MOTIF = [66, 64, 62, 69]
const TIMING = [0.5, 1.25, 2.5, 3.25]
const D_MAJOR = [0, 2, 4, 5, 7, 9, 11]

function harmonyBelow(midi: number): number {
  const degree = D_MAJOR.indexOf((midi - 2) % 12)
  const third = degree + 2
  return midi + D_MAJOR[third % 7] + (third >= 7 ? 12 : 0) - D_MAJOR[degree] - 12
}

export function arrangeJourney(cards: MemoryCard[]): JourneyPlan {
  const ordered = [...cards].sort((a, b) => a.createdAt - b.createdAt)
  const middle = Math.floor(ordered.length / 2)
  const ends = [ordered[0]?.zone, ordered[ordered.length - 1]?.zone]
  const otherPlaces = ordered.slice(1, -1)
    .map((card, index) => ({ card, distance: Math.abs(index + 1 - middle) }))
    .filter(({ card }) => !ends.includes(card.zone))
    .sort((a, b) => a.distance - b.distance)
  const chapters = ordered.length <= 3 ? ordered : [ordered[0], otherPlaces[0]?.card ?? ordered[middle], ordered[ordered.length - 1]]
  const tempo = chapters.length ? Math.round(Math.min(84, Math.max(67, chapters.reduce((total, card) => total + card.bpm, 0) / chapters.length))) : 74
  const notes: JourneyNote[] = []
  chapters.forEach((card, index) => {
    const intensity = card.vibe === 'spark' ? 1.1 : card.vibe === 'homesick' ? 0.83 : 1
    const last = index === chapters.length - 1
    HARMONY.forEach((voicing, bar) => {
      const beat = index * 16 + bar * 4
      const chord = last && bar === 3 ? ENDING : voicing
      const backingBeats = [0, 0.75, 1.5, 2.25]
      backingBeats.forEach((offset, i) => {
        notes.push({ beat: beat + offset, midi: chord[i], velocity: (i === 0 ? 0.48 : 0.32) * intensity, voice: 'backing' })
      })
      const melodyStart = notes.length
      if (bar === 0) {
        MOTIF.forEach((midi, i) => notes.push({
          beat: beat + TIMING[i], midi: midi + (card.major === 'habitat' || card.major === 'other' ? -12 : 0),
          velocity: (0.49 - i * 0.046) * intensity, voice: card.major,
        }))
      } else if (bar === 1) {
        const answer = card.seed % 2 === 0 ? [62, 66, 69] : [66, 62, 57]
        answer.forEach((midi, i) => notes.push({ beat: beat + 0.5 + i * 1.05, midi, velocity: 0.35 * intensity, voice: card.major }))
      } else if (bar === 2) {
        const variation = [66, 64, 62]
        variation.forEach((midi, i) => notes.push({ beat: beat + TIMING[i], midi, velocity: 0.38 * intensity, voice: card.major }))
      } else {
        notes.push({ beat: beat + 0.5, midi: last ? 62 : 64, velocity: 0.46 * intensity, voice: card.major })
        if (last) notes.push({ beat: beat + 2.75, midi: 74, velocity: 0.28, voice: card.major })
      }
      if (index > 0) {
        const melody = notes.slice(melodyStart)
        for (const offset of [0.75, 2.75]) {
          const motif = melody.reduce((previous, note) => note.beat <= beat + offset ? note : previous, melody[0])
          notes.push({ beat: beat + offset, midi: harmonyBelow(motif.midi), velocity: 0.35, voice: card.major })
        }
      }
    })
  })
  return { chapters, tempo, beatsPerChapter: 16, notes }
}
