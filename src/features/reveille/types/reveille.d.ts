import { Timestamp } from 'firebase/firestore'

export type SearchedMusic = {
  id: string
  name: string
  artist: string
  album?: string
  artworkUrl?: string
  durationMs?: number
  /** true when the student typed the song in by hand instead of picking a search result */
  manual?: boolean
}

export type QueuedMusic = {
  id: string
  title: string
  artist: string
  user: string
  /** only on songs applied before 2026-12; new requests stay anonymous */
  userName?: string
  appliedOn: Date
  /** length in seconds; missing on songs applied before durations were stored */
  duration?: number
}

export type PlayedMusic = QueuedMusic & { playedOn: Date }

export type CensoredMusic = QueuedMusic & { censoredOn: Date; reason: string }

export type ReveilleConfig = {
  bannedUsers: { [k: string]: Timestamp }
  maxReveilleApplies: { default: number; [k: string]: number }
  /** legacy song-count limit; still written so older clients keep working */
  playsPerDay: { sareum: number; chungwoon: number }
  /** how many songs fit in one morning — by count, total length, or both (first hit wins) */
  dailyLimit?: { sareum: DailyLimit; chungwoon: DailyLimit }
  /** songs longer than this (seconds) can't be applied; null/0 = no limit */
  maxSongSeconds?: number | null
}

export type DailyLimit = { songs: number | null; minutes: number | null }
