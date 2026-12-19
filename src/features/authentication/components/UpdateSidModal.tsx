import * as React from 'react'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from '@mui/material'
import { signOut } from 'firebase/auth'
import { doc, writeBatch } from 'firebase/firestore'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { CONTACT_EMAIL } from 'data/contact'
import { db } from 'services/firestore'
import { describeStudentId, parseStudentId } from 'utils/studentId'
import { auth } from '../services/auth'
import { authErrorMessage, deleteAccount, reauthenticate } from '../services/account'
import { isStudentIdTaken, writeStudentId } from '../services/studentRecords'

function UpdateStep({
  requiredInfoVer,
  uid,
  onGraduate,
}: {
  requiredInfoVer: number
  uid: string
  onGraduate: () => void
}) {
  const [sid, setSid] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)
  const parsed = parseStudentId(sid)

  const handleSave = async () => {
    if (!parsed) return
    setSaving(true)
    setError(null)
    try {
      if (await isStudentIdTaken(parsed, requiredInfoVer, uid)) {
        setError('이 학번으로 이미 업데이트한 계정이 있어요. 학번을 확인해주세요.')
        return
      }
      // The dialog unmounts by itself once the live user document has the new infoVersion.
      const batch = writeBatch(db)
      writeStudentId(batch, doc(db, 'user', uid), uid, parsed, requiredInfoVer, 'update')
      await batch.commit()
      toast.success('학적을 업데이트했어요')
    } catch (e) {
      console.error(e)
      setError('저장하지 못했어요. 잠시 후 다시 시도해주세요.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <DialogTitle>학적 업데이트</DialogTitle>
      <DialogContent>
        <DialogContentText variant='body2'>
          {requiredInfoVer}학년도 학번을 입력해주세요.
        </DialogContentText>
        <TextField
          autoFocus
          required
          fullWidth
          margin='dense'
          variant='standard'
          label='학번'
          placeholder='2107'
          value={sid}
          error={Boolean(error) || (sid.length === 4 && !parsed)}
          helperText={error ?? describeStudentId(sid)}
          onChange={(e) => {
            setError(null)
            setSid(e.target.value.replace(/\D/g, '').slice(0, 4))
          }}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 4 } }}
        />
      </DialogContent>
      <DialogActions>
        <Button color='inherit' onClick={() => signOut(auth)} disabled={saving}>
          로그아웃
        </Button>
        <Button onClick={handleSave} variant='contained' disabled={!parsed} loading={saving}>
          업데이트
        </Button>
      </DialogActions>
      <DialogActions sx={{ justifyContent: 'center', pt: 0 }}>
        <Button size='small' color='inherit' onClick={onGraduate} disabled={saving}>
          졸업생이신가요?
        </Button>
      </DialogActions>
    </>
  )
}

function GraduateStep({ onBack }: { onBack: () => void }) {
  const navigate = useNavigate()
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [working, setWorking] = React.useState(false)

  const handleWithdraw = async () => {
    const user = auth.currentUser
    if (!user) return
    setWorking(true)
    setError(null)
    try {
      await reauthenticate(user, password)
    } catch (e) {
      console.error(e)
      setError(authErrorMessage(e))
      setWorking(false)
      return
    }
    // Leave the signed-in area first, as on the account page, so deleting the profile doesn't
    // flash the "missing profile" screen.
    navigate('/', { replace: true })
    try {
      await deleteAccount(user)
      toast.success('탈퇴했어요. 졸업 축하하고, 그동안 이용해주셔서 고마워요.')
    } catch (e) {
      console.error(e)
      toast.error(`탈퇴를 끝내지 못했어요. ${CONTACT_EMAIL}로 알려주세요.`)
    }
  }

  return (
    <>
      <DialogTitle>졸업을 축하해요</DialogTitle>
      <DialogContent>
        <DialogContentText variant='body2' sx={{ mb: 1 }}>
          졸업생은 학적을 업데이트할 수 없어서 계정을 더 쓸 수 없어요. 탈퇴하면 회원정보와 대기 중인
          신청곡이 바로 삭제되고 되돌릴 수 없어요. 이미 재생된 곡 기록에는 이름 없이 곡 정보만
          남아요.
        </DialogContentText>
        <DialogContentText variant='body2' sx={{ mb: 1 }}>
          탈퇴하려면 비밀번호를 입력해주세요.
        </DialogContentText>
        <TextField
          autoFocus
          fullWidth
          margin='dense'
          variant='standard'
          label='비밀번호'
          type='password'
          autoComplete='current-password'
          value={password}
          error={Boolean(error)}
          helperText={error}
          onChange={(e) => {
            setError(null)
            setPassword(e.target.value)
          }}
          onKeyDown={(e) => e.key === 'Enter' && password && handleWithdraw()}
        />
      </DialogContent>
      <DialogActions>
        <Button color='inherit' onClick={onBack} disabled={working}>
          돌아가기
        </Button>
        <Button
          color='error'
          variant='contained'
          onClick={handleWithdraw}
          disabled={!password}
          loading={working}
        >
          탈퇴
        </Button>
      </DialogActions>
    </>
  )
}

export default function UpdateSidModal({
  requiredInfoVer,
  uid,
}: {
  requiredInfoVer: number
  uid: string
}) {
  const [graduate, setGraduate] = React.useState(false)

  return (
    <Dialog open fullWidth maxWidth='xs'>
      {graduate ? (
        <GraduateStep onBack={() => setGraduate(false)} />
      ) : (
        <UpdateStep
          requiredInfoVer={requiredInfoVer}
          uid={uid}
          onGraduate={() => setGraduate(true)}
        />
      )}
    </Dialog>
  )
}
