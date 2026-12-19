import { FirebaseError } from 'firebase/app'
import {
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  User,
} from 'firebase/auth'
import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from 'services/firestore'
import { getInfoVersion } from 'utils/getSidVer'
import { formatStudentId, StudentId } from 'utils/studentId'
import { UserData } from '../types/userData'
import { isStudentIdTaken, studentIdClaimRef } from './studentRecords'

export class StudentIdTakenError extends Error {}

/** User-facing message for a failed reauthentication / password change. */
export const authErrorMessage = (error: unknown) => {
  const code = error instanceof FirebaseError ? error.code : ''
  if (code === 'auth/wrong-password' || code === 'auth/invalid-credential')
    return '비밀번호가 맞지 않아요.'
  if (code === 'auth/too-many-requests') return '시도가 너무 많아요. 잠시 후 다시 해주세요.'
  if (code === 'auth/weak-password') return '새 비밀번호가 너무 약해요.'
  return '처리하지 못했어요. 잠시 후 다시 시도해주세요.'
}

/** Sensitive actions (password change, withdrawal) need a fresh sign-in. */
export async function reauthenticate(user: User, password: string) {
  if (!user.email) throw new Error('This account has no email/password sign-in.')
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password))
}

export type ProfileChanges = { name: string; sex: boolean; studentId: StudentId | null }

/**
 * Saves name / sex and, when it changed, the 학번. A new 학번 gets a claim for the current school
 * year and the old claim is released so someone else can use it.
 */
export async function updateProfile(uid: string, current: UserData, next: ProfileChanges) {
  const batch = writeBatch(db)
  const userRef = doc(db, 'user', uid)
  const fields: Record<string, unknown> = {}
  if (next.name !== current.name) fields.name = next.name
  if (next.sex !== current.sex) fields.sex = next.sex

  const id = next.studentId
  const formatted = id && `${id.grade}${id.classNo}${String(id.numberInClass).padStart(2, '0')}`
  if (id && formatted !== formatStudentId(current)) {
    const infoVersion = getInfoVersion()
    if (await isStudentIdTaken(id, infoVersion, uid)) throw new StudentIdTakenError()

    const oldClaim = doc(db, 'studentIds', `${current.infoVersion}_${formatStudentId(current)}`)
    const old = await getDoc(oldClaim)
    if (old.exists() && old.data().uid === uid) batch.delete(oldClaim)

    batch.set(studentIdClaimRef(id, infoVersion), { uid, createdAt: serverTimestamp() })
    Object.assign(fields, {
      grade: id.grade,
      classNo: id.classNo,
      numberInClass: id.numberInClass,
      infoVersion,
      number: deleteField(),
    })
  }

  if (Object.keys(fields).length === 0) return false
  batch.update(userRef, fields)
  await batch.commit()
  return true
}

export async function changePassword(user: User, currentPassword: string, newPassword: string) {
  await reauthenticate(user, currentPassword)
  await updatePassword(user, newPassword)
}

/**
 * Deletes the profile, every 학번 claim and the songs still waiting in a queue, then the sign-in
 * account itself. Songs that were already played stay in the history without a name.
 * Call `reauthenticate` first so deleteUser cannot fail with "requires recent login" after the
 * profile is already gone.
 */
export async function deleteAccount(user: User) {
  const uid = user.uid
  const [claims, sareum, chungwoon] = await Promise.all([
    getDocs(query(collection(db, 'studentIds'), where('uid', '==', uid))),
    getDocs(query(collection(db, 'reveille', 'sareum', 'queue'), where('user', '==', uid))),
    getDocs(query(collection(db, 'reveille', 'chungwoon', 'queue'), where('user', '==', uid))),
  ])
  const batch = writeBatch(db)
  for (const snap of [claims, sareum, chungwoon]) snap.docs.forEach((d) => batch.delete(d.ref))
  batch.delete(doc(db, 'user', uid))
  await batch.commit()

  await deleteUser(user)
}
