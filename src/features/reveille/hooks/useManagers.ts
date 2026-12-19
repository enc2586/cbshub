import * as React from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from 'services/firestore'
import { UserData } from 'features/authentication'

export type ManagerEntry = UserData & { id: string }

/** Live list of accounts that can manage reveille (reveille managers + site administrators). */
function useManagers(enabled = true) {
  const [managers, setManagers] = React.useState<ManagerEntry[] | undefined>(undefined)

  React.useEffect(() => {
    if (!enabled) return
    return onSnapshot(
      query(
        collection(db, 'user'),
        where('authority', 'array-contains-any', ['reveilleManager', 'administrator']),
      ),
      (snapshot) =>
        setManagers(
          snapshot.docs
            .map((doc) => ({ ...(doc.data() as UserData), id: doc.id }))
            .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'ko')),
        ),
      (error) => {
        console.error(error)
        setManagers([])
      },
    )
  }, [enabled])

  return managers
}

export default useManagers
