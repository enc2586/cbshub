import { describe, expect, it } from 'vitest'
import {
  dayLabel,
  dayShortLabel,
  estimateDayFor,
  formatDuration,
  getDailyLimits,
  getMaxSongSeconds,
  groupByDay,
  parseDuration,
  scheduleQueue,
  totalDuration,
} from './schedule'
import { QueuedMusic, ReveilleConfig } from '../types/reveille'

const music = (id: string, duration?: number): QueuedMusic => ({
  id,
  title: id,
  artist: 'a',
  user: 'u',
  userName: 'n',
  appliedOn: new Date(),
  duration,
})

describe('scheduleQueue', () => {
  it('splits by song count', () => {
    const scheduled = scheduleQueue(
      ['a', 'b', 'c', 'd', 'e'].map((id) => music(id)),
      {
        songs: 2,
        minutes: null,
      },
    )
    expect(scheduled.map((m) => m.day)).toEqual([0, 0, 1, 1, 2])
    expect(scheduled.map((m) => m.position)).toEqual([0, 1, 2, 3, 4])
    expect(groupByDay(scheduled).map((g) => g.items.length)).toEqual([2, 2, 1])
  })

  it('splits by total length', () => {
    // 10-minute budget: 4:00 + 5:00 fits, the next 3:00 would make 12:00.
    const queue = [music('a', 240), music('b', 300), music('c', 180), music('d', 400)]
    const scheduled = scheduleQueue(queue, { songs: null, minutes: 10 })
    expect(scheduled.map((m) => m.day)).toEqual([0, 0, 1, 1])
  })

  it('uses whichever limit is hit first', () => {
    const short = ['a', 'b', 'c', 'd'].map((id) => music(id, 60))
    expect(scheduleQueue(short, { songs: 2, minutes: 10 }).map((m) => m.day)).toEqual([0, 0, 1, 1])
    const long = ['a', 'b', 'c'].map((id) => music(id, 400))
    expect(scheduleQueue(long, { songs: 5, minutes: 10 }).map((m) => m.day)).toEqual([0, 1, 2])
  })

  it('gives an over-long song its own day instead of stalling', () => {
    const scheduled = scheduleQueue([music('a', 900), music('b', 60)], { songs: null, minutes: 10 })
    expect(scheduled.map((m) => m.day)).toEqual([0, 1])
  })

  it('assumes 4 minutes for songs without a duration', () => {
    const scheduled = scheduleQueue([music('a'), music('b'), music('c')], {
      songs: null,
      minutes: 8,
    })
    expect(scheduled.map((m) => m.day)).toEqual([0, 0, 1])
  })

  it('never stalls with an empty limit', () => {
    expect(scheduleQueue([music('a'), music('b')], { songs: 0, minutes: null })[1].day).toBe(0)
  })

  it('estimates where a new song lands', () => {
    const queue = [music('a', 240), music('b', 240)]
    expect(estimateDayFor(queue, { songs: 3, minutes: null }, 200)).toBe(0)
    expect(estimateDayFor(queue, { songs: 3, minutes: 10 }, 200)).toBe(1)
  })
})

describe('getDailyLimits', () => {
  const base = { bannedUsers: {}, maxReveilleApplies: { default: 5 } }
  it('falls back to legacy playsPerDay', () => {
    const config = { ...base, playsPerDay: { sareum: 8, chungwoon: 5 } } as ReveilleConfig
    expect(getDailyLimits(config).sareum).toEqual({ songs: 8, minutes: null })
  })
  it('prefers dailyLimit', () => {
    const config = {
      ...base,
      playsPerDay: { sareum: 8, chungwoon: 5 },
      dailyLimit: {
        sareum: { songs: null, minutes: 20 },
        chungwoon: { songs: 5, minutes: 15 },
      },
    } as ReveilleConfig
    expect(getDailyLimits(config)).toEqual(config.dailyLimit)
  })
})

describe('labels', () => {
  // 2026-12-19 05:30 KST and 09:00 KST
  const dawn = new Date('2026-12-19T05:30:00+09:00')
  const morning = new Date('2026-12-19T09:00:00+09:00')

  it('before 07:00 the first group is today', () => {
    expect(dayLabel(0, dawn)).toBe('오늘(예정) 기상음악')
    expect(dayLabel(1, dawn)).toBe('내일 기상음악')
    expect(dayLabel(2, dawn)).toBe('2일 뒤')
    expect(dayShortLabel(0, dawn)).toBe('오늘')
  })

  it('after 07:00 the first group is tomorrow', () => {
    expect(dayLabel(0, morning)).toBe('내일 기상음악')
    expect(dayLabel(1, morning)).toBe('2일 뒤')
    expect(dayShortLabel(0, morning)).toBe('내일')
    expect(dayShortLabel(3, morning)).toBe('4일 후')
  })
})

describe('durations', () => {
  it('formats', () => {
    expect(formatDuration(225)).toBe('3:45')
    expect(formatDuration(3725)).toBe('1:02:05')
  })
  it('parses', () => {
    expect(parseDuration('3:45')).toBe(225)
    expect(parseDuration('3분 45초')).toBe(225)
    expect(parseDuration('4분')).toBe(240)
    expect(parseDuration('3:7')).toBeNull()
    expect(parseDuration('abc')).toBeNull()
  })
  it('parses H:MM:SS', () => {
    expect(parseDuration('1:00:00')).toBe(3600)
    expect(parseDuration('1:02:05')).toBe(3725)
    expect(parseDuration(' 0:07:00 ')).toBe(420)
    expect(parseDuration('1:60:00')).toBeNull()
    expect(parseDuration('1:00:7')).toBeNull()
    expect(parseDuration('1:00:00:00')).toBeNull()
  })
  it('round-trips formatDuration', () => {
    for (const seconds of [0, 5, 59, 60, 225, 420, 599, 3599, 3600, 3725, 7199, 36000]) {
      expect(parseDuration(formatDuration(seconds))).toBe(seconds)
    }
  })
  it('totals, counting unknowns separately', () => {
    expect(totalDuration([{ duration: 100 }, {}, { duration: 50 }])).toEqual({
      seconds: 150,
      unknown: 1,
    })
  })
})

describe('getMaxSongSeconds', () => {
  const base = {
    bannedUsers: {},
    maxReveilleApplies: { default: 5 },
    playsPerDay: { sareum: 5, chungwoon: 5 },
  }
  it('defaults to 7:00 when never configured', () => {
    expect(getMaxSongSeconds(base as ReveilleConfig)).toBe(420)
    expect(getMaxSongSeconds(undefined)).toBe(420)
  })
  it('respects an explicit value or an explicit off', () => {
    expect(getMaxSongSeconds({ ...base, maxSongSeconds: 300 } as ReveilleConfig)).toBe(300)
    expect(getMaxSongSeconds({ ...base, maxSongSeconds: null } as ReveilleConfig)).toBeNull()
  })
})
