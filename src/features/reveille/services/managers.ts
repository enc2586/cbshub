import { arrayRemove, arrayUnion, doc, updateDoc } from 'firebase/firestore'
import { db } from 'services/firestore'

export const grantManager = (uid: string) =>
  updateDoc(doc(db, 'user', uid), { authority: arrayUnion('reveilleManager') })

export const revokeManager = (uid: string, currentUid: string) => {
  if (uid === currentUid) throw new Error('자기 자신의 관리자 권한은 삭제할 수 없어요.')
  return updateDoc(doc(db, 'user', uid), { authority: arrayRemove('reveilleManager') })
}
