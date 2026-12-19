import { useLocation, Outlet, Navigate } from 'react-router-dom'

import useUserData from '../hooks/useUserData'
import { authority } from '../types/userData'

import ValidateAuth from 'pages/ValidateAuth'
import LowAuthority from 'pages/LowAuthority'
import { getInfoVersion } from 'utils/getSidVer'
import { needsYearlyUpdate } from 'utils/studentId'
import UpdateSidModal from './UpdateSidModal'
import useAuth from '../hooks/useAuth'
import MissingProfile from './MissingProfile'

function AuthRequired({ authority }: { authority?: authority[] }) {
  const user = useAuth()
  const userData = useUserData()
  const location = useLocation()
  const requiredInfoVer = getInfoVersion()

  if (user === undefined || userData === undefined) return <ValidateAuth />

  if (user === null) return <Navigate to='/signin' state={{ from: location }} replace />

  if (userData === null) return <MissingProfile />

  if (
    authority &&
    !userData.authority.includes('administrator') &&
    !authority.every((elem) => userData.authority.includes(elem))
  )
    return <LowAuthority needed={authority} />

  if (needsYearlyUpdate(userData, requiredInfoVer))
    return (
      <>
        <UpdateSidModal requiredInfoVer={requiredInfoVer} uid={user.uid} />
        <Outlet />
      </>
    )

  return <Outlet />
}

export default AuthRequired
