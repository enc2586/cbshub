/**
 * 학번 helpers shared by sign-up, the yearly 학적 update and pickers.
 * A 학번 is 4 digits: grade (1) + class (1) + number in class (2), e.g. 2107 = 2학년 1반 7번.
 */
export const MAX_GRADE = 3
export const MAX_CLASS = 3
export const MAX_NUMBER = 20

export type StudentId = { grade: number; classNo: number; numberInClass: number }

/** Partial parse for live helper text while typing ("21" → 2학년 1반 ?번). */
export const describeStudentId = (input: string) => {
  const digits = input.replace(/\D/g, '').slice(0, 4)
  const grade = Number(digits[0] ?? 0)
  const classNo = Number(digits[1] ?? 0)
  const numberInClass = Number(digits.slice(2) || 0)
  return `${grade || '?'}학년 ${classNo || '?'}반 ${numberInClass || '?'}번`
}

export const parseStudentId = (input: string): StudentId | null => {
  if (!/^\d{4}$/.test(input)) return null
  const grade = Number(input[0])
  const classNo = Number(input[1])
  const numberInClass = Number(input.slice(2))
  if (grade < 1 || grade > MAX_GRADE) return null
  if (classNo < 1 || classNo > MAX_CLASS) return null
  if (numberInClass < 1 || numberInClass > MAX_NUMBER) return null
  return { grade, classNo, numberInClass }
}

/**
 * 학번 9999 marks a permanent account (site owner/operators): it is never asked to re-enter
 * the 학번 at the start of a school year.
 */
export const PERMANENT_STUDENT_ID = '9999'

type StoredStudent = {
  grade?: number
  classNo?: number
  numberInClass?: number
  /** Written by the old 학적 update form instead of `numberInClass` (2023–2026 bug). */
  number?: number
}

/** Number in class, preferring the legacy `number` field, which is the newer value when present. */
export const numberInClassOf = (user: StoredStudent) => user.number ?? user.numberInClass ?? 0

export const formatStudentId = (user: StoredStudent) => {
  if (!user.grade || !user.classNo) return ''
  return `${user.grade}${user.classNo}${String(numberInClassOf(user)).padStart(2, '0')}`
}

/** Whether this account must re-enter its 학번 for the current school year. */
export const needsYearlyUpdate = (
  user: StoredStudent & { authority: string[]; infoVersion?: number },
  requiredInfoVersion: number,
) => {
  if (!user.authority.includes('student')) return false // non-student accounts have no 학번
  if (user.authority.includes('administrator')) return false
  if (formatStudentId(user) === PERMANENT_STUDENT_ID) return false
  // Accounts created before infoVersion existed count as outdated.
  return (user.infoVersion ?? 0) < requiredInfoVersion
}
