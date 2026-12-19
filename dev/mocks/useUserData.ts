import type { UserData } from '../../src/features/authentication/types/userData'

const authority: UserData['authority'] = new URLSearchParams(location.search).has('student')
  ? ['student']
  : ['student', 'reveilleManager']

const userData: UserData = {
  authority,
  agreedTermsAt: new Date(),
  email: 'student@example.com',
  name: '최홍제',
  sex: true,
  grade: 2,
  classNo: 1,
  numberInClass: 1,
  reveillesApplied: 2,
  infoVersion: 9999,
}
const useUserData = () => userData
export default useUserData
