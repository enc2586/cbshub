import {
  deleteField,
  doc,
  DocumentReference,
  getDoc,
  serverTimestamp,
  WriteBatch,
} from 'firebase/firestore'
import { db } from 'services/firestore'
import { StudentId } from 'utils/studentId'

/**
 * One claim document per 학번 per school year: `studentIds/{infoVersion}_{학번}` → `{ uid }`.
 * It lets the duplicate check work without reading other people's profiles, and the security
 * rules require a matching claim whenever a profile's 학번 is written.
 */
export const studentIdClaimRef = (id: StudentId, infoVersion: number) =>
  doc(
    db,
    'studentIds',
    `${infoVersion}_${id.grade}${id.classNo}${String(id.numberInClass).padStart(2, '0')}`,
  )

/** True when another account already claimed this 학번 for the given school year. */
export async function isStudentIdTaken(id: StudentId, infoVersion: number, exceptUid?: string) {
  const claim = await getDoc(studentIdClaimRef(id, infoVersion))
  return claim.exists() && claim.data().uid !== exceptUid
}

/** Adds the claim + the profile's 학번 fields to a batch (sign-up and the yearly update). */
export function writeStudentId(
  batch: WriteBatch,
  userRef: DocumentReference,
  uid: string,
  id: StudentId,
  infoVersion: number,
  mode: 'create' | 'update',
) {
  batch.set(studentIdClaimRef(id, infoVersion), { uid, createdAt: serverTimestamp() })
  const fields = {
    grade: id.grade,
    classNo: id.classNo,
    numberInClass: id.numberInClass,
    infoVersion,
  }
  if (mode === 'update') batch.update(userRef, { ...fields, number: deleteField() })
  return fields
}
