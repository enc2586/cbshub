import { describe, expect, it } from 'vitest'
import { formatStudentId, needsYearlyUpdate, numberInClassOf, parseStudentId } from './studentId'

describe('parseStudentId', () => {
  it('accepts valid 학번', () => {
    expect(parseStudentId('2107')).toEqual({ grade: 2, classNo: 1, numberInClass: 7 })
  })
  it.each(['0107', '4107', '2407', '2100', '2121', '210', 'abcd'])('rejects %s', (sid) => {
    expect(parseStudentId(sid)).toBeNull()
  })
})

describe('legacy number field', () => {
  it('prefers `number`, which the old update form wrote with the newer value', () => {
    expect(numberInClassOf({ numberInClass: 6, number: 9 })).toBe(9)
    expect(formatStudentId({ grade: 2, classNo: 1, numberInClass: 6, number: 9 })).toBe('2109')
  })
})

describe('needsYearlyUpdate', () => {
  const student = { authority: ['student'], grade: 2, classNo: 1, numberInClass: 7 }
  it('asks outdated students', () => {
    expect(needsYearlyUpdate({ ...student, infoVersion: 2025 }, 2026)).toBe(true)
    expect(needsYearlyUpdate({ ...student }, 2026)).toBe(true)
    expect(needsYearlyUpdate({ ...student, infoVersion: 2026 }, 2026)).toBe(false)
  })
  it('skips teachers, administrators and 9999', () => {
    expect(needsYearlyUpdate({ authority: ['teacher'] }, 2026)).toBe(false)
    expect(needsYearlyUpdate({ ...student, authority: ['student', 'administrator'] }, 2026)).toBe(
      false,
    )
    expect(
      needsYearlyUpdate(
        { authority: ['student'], grade: 9, classNo: 9, numberInClass: 99, infoVersion: 2020 },
        2026,
      ),
    ).toBe(false)
  })
})
