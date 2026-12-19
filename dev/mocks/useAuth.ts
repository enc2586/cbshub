import type { User } from 'firebase/auth'
import { ME } from './store'

const user = { uid: ME, email: 'student@example.com' } as User
const useAuth = () => user
export default useAuth
