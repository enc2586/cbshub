import { FieldValue } from 'firebase/firestore'

export type UserData = {
  authority: authority[]
  agreedTermsAt: Date
  email: string
  name: string
  sex: boolean
  grade: number
  classNo: number
  numberInClass: number
  /** legacy field written by the old 학적 update form; see utils/studentId */
  number?: number
  infoVersion: number
}

export type UserDataForSignUp = Omit<UserData, 'agreedTermsAt'> & { agreedTermsAt: FieldValue }

export type authority = 'student' | 'administrator' | 'reveilleManager'
