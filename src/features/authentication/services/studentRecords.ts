import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from 'services/firestore'
import { StudentId, numberInClassOf } from 'utils/studentId'
import { UserData } from '../types/userData'

/**
 * Returns true when another account already holds this 학번 for the given school year.
 * Matches on grade/class/year and compares the number client-side, because older accounts
 * stored the updated number in `number` instead of `numberInClass`.
 */
export async function isStudentIdTaken(id: StudentId, infoVersion: number, exceptUid?: string) {
  const snapshot = await getDocs(
    query(
      collection(db, 'user'),
      where('grade', '==', id.grade),
      where('classNo', '==', id.classNo),
      where('infoVersion', '==', infoVersion),
    ),
  )
  return snapshot.docs.some(
    (doc) => doc.id !== exceptUid && numberInClassOf(doc.data() as UserData) === id.numberInClass,
  )
}
