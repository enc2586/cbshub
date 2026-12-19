import { describe, expect, it } from 'vitest'
import { dayLabel, groupByDay, scheduleQueue } from './schedule'
import { QueuedMusic } from '../types/reveille'

const music = (id: string): QueuedMusic => ({
  id,
  title: id,
  artist: 'a',
  user: 'u',
  userName: 'n',
  appliedOn: new Date(),
})

describe('scheduleQueue', () => {
  it('assigns each song a day based on plays per day', () => {
    const scheduled = scheduleQueue(['a', 'b', 'c', 'd', 'e'].map(music), 2)
    expect(scheduled.map((m) => m.day)).toEqual([0, 0, 1, 1, 2])
    expect(scheduled.map((m) => m.position)).toEqual([0, 1, 2, 3, 4])
    expect(groupByDay(scheduled).map((g) => g.items.length)).toEqual([2, 2, 1])
  })

  it('never divides by zero', () => {
    expect(scheduleQueue([music('a')], 0)[0].day).toBe(0)
  })

  it('labels days', () => {
    expect(dayLabel(0)).toBe('다음 기상')
    expect(dayLabel(2)).toBe('3일째 기상')
  })
})
