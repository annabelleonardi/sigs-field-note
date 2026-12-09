import { MAJORS, VIBES, type MajorId, type MemoryCard, type VibeId } from '../data/echoes'

const PROFILE_KEY = 'sigs_fieldnote_profile_v1'

interface Profile {
  major?: MajorId
  vibe?: VibeId
  hometown?: string
}

export function loadProfile(): Profile {
  try {
    const stored = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? 'null') as Record<string, unknown> | null
    if (!stored) return {}
    return {
      major: MAJORS.find(({ id }) => id === stored.major)?.id,
      vibe: VIBES.find(({ id }) => id === stored.vibe)?.id,
      hometown: typeof stored.hometown === 'string' ? stored.hometown : undefined,
    }
  } catch {
    return {}
  }
}

export function updateProfile(changes: Profile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ ...loadProfile(), ...changes }))
  } catch {
    // Personal preferences are optional when browser storage is unavailable.
  }
}

function isExample(card: MemoryCard): boolean {
  return card.id.startsWith('seed-') || card.id.startsWith('study-')
}

export function initialHometown(card: MemoryCard): string {
  return card.hometown || (isExample(card) ? '' : loadProfile().hometown ?? '')
}

export function rememberHometown(card: MemoryCard): void {
  if (!isExample(card)) updateProfile({ hometown: card.hometown })
}
