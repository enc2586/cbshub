import { addDoc, collection, deleteDoc, doc, serverTimestamp } from 'firebase/firestore'
import { db } from 'services/firestore'
import { Dormitory } from 'types/dormitories'
import { ReveilleConfig, SearchedMusic } from '../types/reveille'
import { getBanDueDate } from '../utils/schedule'

/**
 * Applies a song. The applicant's name is no longer copied onto the queue item: requests are
 * anonymous to other students, and administrators look the name up from `user` instead.
 */
export async function applyReveille(uid: string, dormitory: Dormitory, music: SearchedMusic) {
  const reveilleData: Record<string, unknown> = {
    title: music.name,
    artist: music.artist,
    user: uid,
    appliedOn: serverTimestamp(),
  }
  if (music.durationMs) reveilleData.duration = Math.round(music.durationMs / 1000)

  return addDoc(collection(db, 'reveille', dormitory, 'queue'), reveilleData)
}

export async function removeReveille(dormitory: Dormitory, id: string) {
  return deleteDoc(doc(db, 'reveille', dormitory, 'queue', id))
}

/** Ban due date if still active. Expired entries are pruned by managers when saving settings. */
export function isBanned(uid: string, reveilleConfig: ReveilleConfig): Date | false {
  return getBanDueDate(uid, reveilleConfig) ?? false
}
