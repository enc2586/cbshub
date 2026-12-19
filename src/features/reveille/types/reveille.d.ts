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
  userName: string
  appliedOn: Date
}

export type PlayedMusic = QueuedMusic & { playedOn: Date }

export type CensoredMusic = QueuedMusic & { censoredOn: Date; reason: string }

export type ReveilleConfig = {
  bannedUsers: { [k: string]: Timestamp }
  maxReveilleApplies: { default: number; [k: string]: number }
  playsPerDay: { sareum: number; chungwoon: number }
}
