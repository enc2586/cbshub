import useAuth from './hooks/useAuth'
import useUserData from './hooks/useUserData'
import useStudents from './hooks/useStudents'
export { useAuth, useUserData, useStudents }

import type { authority, UserData, UserDataForSignUp } from './types/userData'
export type { authority, UserData, UserDataForSignUp }

import AuthRequired from './components/AuthRequired'
export { AuthRequired }

// TODO: 나중에 꼭 없앨 것!
import { auth } from './services/auth'
export { auth }
