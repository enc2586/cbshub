import * as React from 'react'
import useAuth from './useAuth'
import { UserData } from '../types/userData'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from 'services/firestore'

function useUserData() {
  const user = useAuth()
  const [userData, setUserData] = React.useState<UserData | undefined | null>(undefined)

  React.useEffect(() => {
    if (user === undefined || user === null) {
      setUserData(user)
    } else {
      const userRef = doc(db, 'user', user.uid)
      // A signed-in account without a user document (e.g. sign-up interrupted) resolves to null
      // instead of staying "loading" forever; AuthRequired shows a recovery screen for it.
      return onSnapshot(
        userRef,
        (doc) => setUserData(doc.exists() ? (doc.data() as UserData) : null),
        (error) => {
          console.error(error)
          setUserData(null)
        },
      )
    }
  }, [user])

  return userData
}

export default useUserData
