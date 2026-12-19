import * as React from 'react'
import { Timestamp } from 'firebase/firestore'
import type {
  CensoredMusic,
  PlayedMusic,
  QueuedMusic,
  ReveilleConfig,
} from '../../src/features/reveille/types/reveille'
import type { Dormitory } from '../../src/types/dormitories'

export const ME = 'me'

const songs: [string, string][] = [
  ['Supernova', 'aespa'],
  ['Ditto', 'NewJeans'],
  ['한 페이지가 될 수 있게', 'DAY6'],
  ['Love wins all', 'IU'],
  ['Magnetic', 'ILLIT'],
  ['APT.', 'ROSÉ & Bruno Mars'],
  ['Welcome to the Show', 'DAY6'],
  ['Small girl (feat. 도경수)', '이영지'],
  ['Hype Boy', 'NewJeans'],
  ['Shake It Off', 'Taylor Swift'],
  ['Good Day', 'IU'],
  ['How Sweet', 'NewJeans'],
  ['Drowning', 'WOODZ'],
  ['Bohemian Rhapsody', 'Queen'],
  ['Spicy', 'aespa'],
  ['청춘만화', '이무진'],
]
const names = ['김민준', '이서연', '박지호', '최유진', '정하윤', '강도윤']

const base = new Date('2026-12-18T21:00:00+09:00').getTime()
const queued = (dorm: Dormitory): QueuedMusic[] =>
  songs.map(([title, artist], i) => ({
    id: `${dorm}-${i}`,
    title,
    artist,
    user: i === 6 || i === 11 ? ME : `user-${i % names.length}`,
    userName: i === 6 || i === 11 ? '최홍제' : names[i % names.length],
    appliedOn: new Date(base + i * 17 * 60 * 1000),
  }))

const playedSongs: [string, string][] = [
  ['Whiplash', 'aespa'],
  ['Armageddon', 'aespa'],
  ['Super Shy', 'NewJeans'],
  ['Seven (feat. Latto)', '정국'],
  ['밤편지', '아이유'],
  ['Lemon', '米津玄師'],
  ['Hot', 'SEVENTEEN'],
]

type State = {
  queue: Record<Dormitory, QueuedMusic[]>
  played: Record<Dormitory, PlayedMusic[]>
  censored: Record<Dormitory, CensoredMusic[]>
  config: ReveilleConfig
}

let state: State = {
  queue: { sareum: queued('sareum'), chungwoon: queued('chungwoon').slice(0, 4) },
  played: {
    sareum: playedSongs.map(([title, artist], i) => ({
      id: `p${i}`,
      title,
      artist,
      user: 'x',
      userName: 'x',
      appliedOn: new Date(base - (i + 2) * 86400000),
      playedOn: new Date(base - Math.floor(i / 5) * 86400000 - 86400000),
    })),
    chungwoon: [],
  },
  censored: {
    sareum: [
      {
        id: 'c0',
        title: '(가사 수위 높은 곡)',
        artist: '어떤 가수',
        user: 'x',
        userName: 'x',
        appliedOn: new Date(base - 3 * 86400000),
        censoredOn: new Date(base - 2 * 86400000),
        reason: '가사에 욕설이 포함되어 있어요',
      },
    ],
    chungwoon: [],
  },
  config: {
    bannedUsers: {} as Record<string, Timestamp>,
    maxReveilleApplies: { default: 5 },
    playsPerDay: { sareum: 5, chungwoon: 5 },
  },
}

const listeners = new Set<() => void>()
export const getState = () => state
export const setState = (updater: (s: State) => State) => {
  state = updater(state)
  listeners.forEach((l) => l())
}
export const useMockState = <T>(select: (s: State) => T) =>
  React.useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => select(state),
  )
