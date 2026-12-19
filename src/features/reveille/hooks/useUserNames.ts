import * as React from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from 'services/firestore'

/** Looks up display names for the given uids (administrators only; cached per session). */
function useUserNames(uids: string[], enabled: boolean) {
  const [names, setNames] = React.useState<Record<string, string>>({})
  const key = enabled ? [...new Set(uids)].sort().join(',') : ''

  React.useEffect(() => {
    if (!key) return
    const missing = key.split(',').filter((uid) => !(uid in names))
    if (missing.length === 0) return
    let cancelled = false
    Promise.all(
      missing.map(async (uid) => {
        const snap = await getDoc(doc(db, 'user', uid)).catch(() => null)
        return [uid, (snap?.data()?.name as string | undefined) ?? '(탈퇴)'] as const
      }),
    ).then((entries) => {
      if (!cancelled) setNames((prev) => ({ ...prev, ...Object.fromEntries(entries) }))
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return names
}

export default useUserNames
