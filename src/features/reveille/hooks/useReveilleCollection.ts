import * as React from 'react'
import {
  collection,
  limit as limitTo,
  onSnapshot,
  orderBy,
  query,
  QueryConstraint,
  Timestamp,
  where,
} from 'firebase/firestore'
import { db } from 'services/firestore'
import { dormitories } from 'data/dormitories'
import { Dormitory } from 'types/dormitories'

type ByDormitory<T> = Record<Dormitory, T[]>
export type CollectionState<T> = { data: ByDormitory<T>; loading: boolean; error: Error | null }

const toDate = (value: unknown) =>
  value instanceof Timestamp ? value.toDate() : value instanceof Date ? value : new Date()

/**
 * Live-subscribes to `reveille/{dormitory}/{name}` for every dormitory.
 * Server timestamps are read as estimates so a freshly applied song (whose timestamp is still
 * pending) shows up immediately instead of crashing the listener.
 */
export function useReveilleCollection<T>(
  name: 'queue' | 'played' | 'censored',
  {
    orderField,
    direction,
    dateFields,
    max,
    sinceDays,
    enabled = true,
  }: {
    orderField: string
    direction: 'asc' | 'desc'
    dateFields: string[]
    max?: number
    /** only documents whose `orderField` is within the last N days */
    sinceDays?: number
    enabled?: boolean
  },
): CollectionState<T> {
  const [state, setState] = React.useState<CollectionState<T>>({
    data: { sareum: [], chungwoon: [] },
    loading: true,
    error: null,
  })

  React.useEffect(() => {
    if (!enabled) return
    const pending = new Set<Dormitory>(dormitories)
    const unsubscribes = dormitories.map((dormitory) => {
      const constraints: QueryConstraint[] = [orderBy(orderField, direction)]
      if (sinceDays) {
        const since = new Date()
        since.setDate(since.getDate() - sinceDays)
        constraints.unshift(where(orderField, '>=', since))
      }
      if (max) constraints.push(limitTo(max))

      return onSnapshot(
        query(collection(db, 'reveille', dormitory, name), ...constraints),
        (snapshot) => {
          const items = snapshot.docs.map((doc) => {
            const data = doc.data({ serverTimestamps: 'estimate' })
            for (const field of dateFields) data[field] = toDate(data[field])
            return { ...data, id: doc.id } as T
          })
          pending.delete(dormitory)
          setState((prev) => ({
            data: { ...prev.data, [dormitory]: items },
            loading: pending.size > 0,
            error: null,
          }))
        },
        (error) => setState((prev) => ({ ...prev, loading: false, error })),
      )
    })
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, orderField, direction, max, sinceDays, enabled])

  return state
}
