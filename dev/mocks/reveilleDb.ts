import type { Dormitory } from '../../src/types/dormitories'
import type { ReveilleConfig, SearchedMusic } from '../../src/features/reveille/types/reveille'
import { setState } from './store'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function applyReveille(
  uid: string,
  dorm: Dormitory,
  music: SearchedMusic,
  userName = '',
) {
  await wait(400)
  setState((s) => ({
    ...s,
    queue: {
      ...s.queue,
      [dorm]: [
        ...s.queue[dorm],
        {
          id: `new-${Date.now()}`,
          title: music.name,
          artist: music.artist,
          user: uid,
          userName,
          appliedOn: new Date(),
        },
      ],
    },
  }))
}

export async function removeReveille(dorm: Dormitory, id: string) {
  await wait(300)
  setState((s) => ({
    ...s,
    queue: { ...s.queue, [dorm]: s.queue[dorm].filter((m) => m.id !== id) },
  }))
}

export function isBanned(_uid: string, _config: ReveilleConfig): Date | false {
  return false
}
