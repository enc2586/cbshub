import * as React from 'react'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import { FirebaseError } from 'firebase/app'
import { User } from 'firebase/auth'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { CONTACT_EMAIL } from 'data/contact'
import { auth, useAuth, useUserData, UserData } from 'features/authentication'
import {
  changePassword,
  deleteAccount,
  reauthenticate,
  StudentIdTakenError,
  updateProfile,
} from 'features/authentication/services/account'
import {
  describeStudentId,
  formatStudentId,
  parseStudentId,
  PERMANENT_STUDENT_ID,
} from 'utils/studentId'

const authErrorMessage = (error: unknown) => {
  const code = error instanceof FirebaseError ? error.code : ''
  if (code === 'auth/wrong-password' || code === 'auth/invalid-credential')
    return '비밀번호가 맞지 않아요.'
  if (code === 'auth/too-many-requests') return '시도가 너무 많아요. 잠시 후 다시 해주세요.'
  if (code === 'auth/weak-password') return '새 비밀번호가 너무 약해요.'
  return '처리하지 못했어요. 잠시 후 다시 시도해주세요.'
}

const formatDate = (value?: string) =>
  value
    ? new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'Asia/Seoul' }).format(
        new Date(value),
      )
    : '-'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Paper sx={{ p: { xs: 2.5, sm: 3 }, borderRadius: 3 }}>
      <Stack spacing={2}>
        <Typography variant='h6'>{title}</Typography>
        {children}
      </Stack>
    </Paper>
  )
}

function ProfileForm({ user, userData }: { user: User; userData: UserData }) {
  const permanent = formatStudentId(userData) === PERMANENT_STUDENT_ID
  const [name, setName] = React.useState(userData.name)
  const [sid, setSid] = React.useState(formatStudentId(userData))
  const [sex, setSex] = React.useState(userData.sex)
  const [sidError, setSidError] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)

  const trimmed = name.trim()
  const studentId = permanent ? null : parseStudentId(sid)
  const sidValid = permanent || studentId !== null
  const changed =
    trimmed !== userData.name || sex !== userData.sex || sid !== formatStudentId(userData)
  const valid = trimmed.length > 0 && trimmed.length <= 30 && sidValid

  const handleSave = async () => {
    setSaving(true)
    setSidError(null)
    try {
      await updateProfile(user.uid, userData, { name: trimmed, sex, studentId })
      toast.success('회원정보를 저장했어요')
    } catch (error) {
      if (error instanceof StudentIdTakenError) {
        setSidError('이 학번으로 가입한 계정이 이미 있어요.')
      } else {
        console.error(error)
        toast.error('저장하지 못했어요. 잠시 후 다시 시도해주세요.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Section title='회원정보'>
      <TextField label='이메일' value={user.email ?? ''} disabled helperText='이메일은 바꿀 수 없어요.' />
      <Stack direction='row' spacing={1} sx={{ alignItems: 'flex-start' }}>
        <TextField
          sx={{ flex: 1, minWidth: 0 }}
          label='학번'
          value={sid}
          disabled={permanent}
          error={Boolean(sidError) || (sid.length === 4 && !sidValid)}
          helperText={sidError ?? (permanent ? '고정 학번' : describeStudentId(sid))}
          onChange={(e) => {
            setSidError(null)
            setSid(e.target.value.replace(/\D/g, '').slice(0, 4))
          }}
          slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 4 } }}
        />
        <TextField
          sx={{ flex: 1, minWidth: 0 }}
          label='이름'
          value={name}
          error={trimmed.length === 0}
          onChange={(e) => setName(e.target.value.slice(0, 30))}
        />
        <ToggleButtonGroup
          color='primary'
          sx={{ height: 56, flexShrink: 0 }}
          value={sex}
          exclusive
          onChange={(_e, next: boolean | null) => next !== null && setSex(next)}
        >
          <ToggleButton value={true}>남</ToggleButton>
          <ToggleButton value={false}>여</ToggleButton>
        </ToggleButtonGroup>
      </Stack>
      <Button
        variant='contained'
        onClick={handleSave}
        disabled={!changed || !valid}
        loading={saving}
      >
        저장
      </Button>
    </Section>
  )
}

function PasswordForm({ user }: { user: User }) {
  const [current, setCurrent] = React.useState('')
  const [next, setNext] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      await changePassword(user, current, next)
      setCurrent('')
      setNext('')
      toast.success('비밀번호를 바꿨어요')
    } catch (e) {
      console.error(e)
      setError(authErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Section title='비밀번호 변경'>
      <TextField
        label='현재 비밀번호'
        type='password'
        autoComplete='current-password'
        value={current}
        error={Boolean(error)}
        helperText={error}
        onChange={(e) => {
          setError(null)
          setCurrent(e.target.value)
        }}
      />
      <TextField
        label='새 비밀번호'
        type='password'
        autoComplete='new-password'
        value={next}
        error={next.length > 0 && next.length < 6}
        helperText='6자 이상'
        onChange={(e) => setNext(e.target.value)}
      />
      <Button
        variant='outlined'
        onClick={handleSave}
        disabled={!current || next.length < 6}
        loading={saving}
      >
        비밀번호 변경
      </Button>
    </Section>
  )
}

function WithdrawSection({ user, userData }: { user: User; userData: UserData }) {
  const navigate = useNavigate()
  const [open, setOpen] = React.useState(false)
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [working, setWorking] = React.useState(false)
  const isAdmin = userData.authority.includes('administrator')

  const handleWithdraw = async () => {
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
    // Leave the signed-in area first: deleting the profile would otherwise swap this page for
    // the "missing profile" screen and then the sign-in redirect.
    navigate('/', { replace: true })
    try {
      await deleteAccount(user)
      toast.success('탈퇴했어요. 그동안 이용해주셔서 고마워요.')
    } catch (e) {
      console.error(e)
      toast.error(`탈퇴를 끝내지 못했어요. ${CONTACT_EMAIL}로 알려주세요.`)
    }
  }

  return (
    <Section title='탈퇴'>
      <Typography variant='body2' sx={{ color: 'text.secondary' }}>
        탈퇴하면 회원정보와 대기 중인 신청곡이 바로 삭제되고 되돌릴 수 없어요. 이미 재생된 곡
        기록에는 이름 없이 곡 정보만 남아요.
      </Typography>
      {isAdmin && <Alert severity='info'>사이트 관리자 계정은 탈퇴할 수 없어요.</Alert>}
      <Button
        color='error'
        variant='outlined'
        disabled={isAdmin}
        onClick={() => {
          setPassword('')
          setError(null)
          setOpen(true)
        }}
      >
        탈퇴하기
      </Button>

      <Dialog open={open} onClose={() => !working && setOpen(false)} fullWidth maxWidth='xs'>
        <DialogTitle>정말 탈퇴할까요?</DialogTitle>
        <DialogContent>
          <DialogContentText variant='body2' sx={{ mb: 1 }}>
            확인을 위해 비밀번호를 입력해주세요.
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
          <Button color='inherit' onClick={() => setOpen(false)} disabled={working}>
            취소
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
      </Dialog>
    </Section>
  )
}

function Account() {
  // Rendered inside AuthRequired, so both are loaded here.
  const user = useAuth() ?? auth.currentUser
  const userData = useUserData()
  if (!user || !userData) return null

  return (
    <Stack spacing={2} sx={{ maxWidth: 480, mx: 'auto' }}>
      <Stack spacing={0.5} sx={{ px: 0.5 }}>
        <Typography variant='h5' sx={{ color: 'text.primary' }}>
          내 정보
        </Typography>
        <Typography variant='body2' sx={{ color: 'text.secondary' }}>
          가입 {formatDate(user.metadata.creationTime)} · 마지막 로그인{' '}
          {formatDate(user.metadata.lastSignInTime)}
        </Typography>
      </Stack>
      <ProfileForm user={user} userData={userData} />
      <PasswordForm user={user} />
      <WithdrawSection user={user} userData={userData} />
      <Divider />
      <Typography variant='caption' sx={{ color: 'text.secondary', px: 0.5 }}>
        1년 넘게 접속하지 않은 계정은 그다음 달 1일에 자동으로 탈퇴 처리돼요.
      </Typography>
    </Stack>
  )
}

export default Account
