import { QueuedMusic, ReveilleConfig } from '../types/reveille'

export type ScheduledMusic = QueuedMusic & {
  /** 0-based index in the dormitory queue */
  position: number
  /** 0 = the next morning, 1 = the morning after, … (estimate based on plays per day) */
  day: number
}

export const scheduleQueue = (queue: QueuedMusic[], playsPerDay: number): ScheduledMusic[] => {
  const perDay = Math.max(1, playsPerDay || 1)
  return queue.map((music, position) => ({
    ...music,
    position,
    day: Math.floor(position / perDay),
  }))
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

export const dayLabel = (day: number) => (day === 0 ? '다음 기상' : `${day + 1}일째 기상`)

export const dayShortLabel = (day: number) => (day === 0 ? '다음 기상 때' : `${day + 1}일째`)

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
