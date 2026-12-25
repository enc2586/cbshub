import { Dormitory } from 'types/dormitories'
import { DailyLimit, QueuedMusic, ReveilleConfig } from '../types/reveille'

export type ScheduledMusic = QueuedMusic & {
  /** 0-based index in the dormitory queue */
  position: number
  /** 0 = the next 07:00 play, 1 = the one after, … (estimate) */
  day: number
}

/** Songs saved before durations were stored are assumed to be this long when scheduling. */
export const ASSUMED_SONG_SECONDS = 240

export const DEFAULT_LIMIT: DailyLimit = { songs: 5, minutes: null }

/** Reads the per-dormitory daily limit, falling back to the legacy `playsPerDay` field. */
export const getDailyLimits = (
  config: ReveilleConfig | undefined,
): Record<Dormitory, DailyLimit> => {
  const pick = (dorm: Dormitory): DailyLimit => {
    const limit = config?.dailyLimit?.[dorm]
    if (limit && (limit.songs || limit.minutes)) return limit
    const legacy = config?.playsPerDay?.[dorm]
    return legacy ? { songs: legacy, minutes: null } : DEFAULT_LIMIT
  }
  return { sareum: pick('sareum'), chungwoon: pick('chungwoon') }
}

/**
 * Default cap for a single song: 7:00. In 9,000+ songs played on CBSHUB (2023–2026) the 99th
 * percentile is about 5:00 and almost nothing legitimate passes 6:00, while the songs managers
 * had to censor for length were 9-minute tracks, cyphers and 1-hour loops. So 7:00 only stops abuse.
 */
export const DEFAULT_MAX_SONG_SECONDS = 7 * 60

/** `undefined` (never configured) → default cap; `null`/0 → the manager turned the cap off. */
export const getMaxSongSeconds = (config: ReveilleConfig | undefined) => {
  const value = config?.maxSongSeconds
  if (value === undefined) return DEFAULT_MAX_SONG_SECONDS
  return value || null
}

const effectiveSeconds = (duration: number | undefined) =>
  duration && duration > 0 ? duration : ASSUMED_SONG_SECONDS

/**
 * Splits the queue into days. A day ends when adding the next song would exceed the song count
 * or the total length — whichever comes first. Every day plays at least one song, so a single
 * song longer than the time budget still gets its own day instead of blocking the queue.
 */
export const scheduleQueue = (queue: QueuedMusic[], limit: DailyLimit): ScheduledMusic[] => {
  let day = 0
  let count = 0
  let seconds = 0
  return queue.map((music, position) => {
    const length = effectiveSeconds(music.duration)
    if (count > 0 && exceeds(limit, count, seconds, length)) {
      day += 1
      count = 0
      seconds = 0
    }
    count += 1
    seconds += length
    return { ...music, position, day }
  })
}

const exceeds = (limit: DailyLimit, count: number, seconds: number, nextLength: number) =>
  (limit.songs != null && limit.songs > 0 && count + 1 > limit.songs) ||
  (limit.minutes != null && limit.minutes > 0 && seconds + nextLength > limit.minutes * 60)

/** Day a new song (of the given length) would land on if appended now. */
export const estimateDayFor = (queue: QueuedMusic[], limit: DailyLimit, duration?: number) => {
  const probe = { duration } as QueuedMusic
  const scheduled = scheduleQueue([...queue, probe], limit)
  return scheduled[scheduled.length - 1].day
}

export const groupByDay = (scheduled: ScheduledMusic[]) => {
  const groups: { day: number; items: ScheduledMusic[] }[] = []
  for (const item of scheduled) {
    const last = groups[groups.length - 1]
    if (last && last.day === item.day) last.items.push(item)
    else groups.push({ day: item.day, items: [item] })
  }
  return groups
}

/** Total length of a group; `unknown` counts songs without a stored duration. */
export const totalDuration = (items: Pick<QueuedMusic, 'duration'>[]) => {
  let seconds = 0
  let unknown = 0
  for (const item of items) {
    if (item.duration && item.duration > 0) seconds += item.duration
    else unknown += 1
  }
  return { seconds, unknown }
}

/** "5곡 · 18:20", or "5곡 · 약 20:00" when some lengths are unknown (assumed 4:00 each). */
export const groupSummary = (items: Pick<QueuedMusic, 'duration'>[]) => {
  const { seconds, unknown } = totalDuration(items)
  if (seconds === 0 && unknown === items.length) return `${items.length}곡`
  if (unknown === 0) return `${items.length}곡 · ${formatDuration(seconds)}`
  return `${items.length}곡 · 약 ${formatDuration(seconds + unknown * ASSUMED_SONG_SECONDS)}`
}

// ---- Labels -------------------------------------------------------------------------------
// Music plays every day at 07:00 KST. Before 07:00 the first group is still today's.

export const WAKE_UP_HOUR = 7

const kstHour = (now: Date) =>
  Number(
    new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hourCycle: 'h23',
      timeZone: 'Asia/Seoul',
    }).format(now),
  )

/** How many calendar days from today the given schedule day falls on (0 = today). */
export const daysAhead = (day: number, now = new Date()) =>
  day + (kstHour(now) < WAKE_UP_HOUR ? 0 : 1)

/** Group header: 오늘(예정) 기상음악 / 내일 기상음악 / N일 뒤 */
export const dayLabel = (day: number, now = new Date()) => {
  const ahead = daysAhead(day, now)
  if (ahead === 0) return '오늘(예정) 기상음악'
  if (ahead === 1) return '내일 기상음악'
  return `${ahead}일 뒤`
}

/** Short form for chips and the apply sheet: 오늘 / 내일 / N일 후 */
export const dayShortLabel = (day: number, now = new Date()) => {
  const ahead = daysAhead(day, now)
  if (ahead === 0) return '오늘'
  if (ahead === 1) return '내일'
  return `${ahead}일 후`
}

// ---- Durations ----------------------------------------------------------------------------

export const formatDuration = (seconds: number) => {
  const total = Math.round(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/**
 * Parses "3:45", "1:00:00" (H:MM:SS, as `formatDuration` prints for an hour or more),
 * "3분 45초" → seconds, or null when invalid.
 */
export const parseDuration = (input: string): number | null => {
  const text = input.trim()
  if (text === '') return null
  const hms = text.match(/^(\d{1,2}):([0-5]\d):([0-5]\d)$/)
  if (hms) return Number(hms[1]) * 3600 + Number(hms[2]) * 60 + Number(hms[3])
  const colon = text.match(/^(\d{1,2}):([0-5]\d)$/)
  if (colon) return Number(colon[1]) * 60 + Number(colon[2])
  const korean = text.match(/^(?:(\d{1,2})\s*분)?\s*(?:(\d{1,2})\s*초)?$/)
  if (korean && (korean[1] || korean[2]))
    return Number(korean[1] ?? 0) * 60 + Number(korean[2] ?? 0)
  return null
}

export const describeLimit = (limit: DailyLimit) => {
  const parts: string[] = []
  if (limit.songs) parts.push(`${limit.songs}곡`)
  if (limit.minutes) parts.push(`${limit.minutes}분`)
  return parts.join(' 또는 ')
}

// ---- Applies / bans -----------------------------------------------------------------------

/** Pure version of the ban check (no Firestore side effects), for display. */
export const getBanDueDate = (uid: string, config: ReveilleConfig | undefined): Date | null => {
  const timestamp = config?.bannedUsers?.[uid]
  if (!timestamp) return null
  const due = timestamp.toDate()
  return due > new Date() ? due : null
}

export const getMaxApplies = (uid: string | undefined, config: ReveilleConfig | undefined) => {
  if (!config) return 5
  if (uid && uid in config.maxReveilleApplies) return config.maxReveilleApplies[uid]
  return config.maxReveilleApplies.default
}
