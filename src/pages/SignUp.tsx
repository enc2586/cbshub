import {
  Stack,
  Typography,
  TextField,
  Button,
  Paper,
  ToggleButtonGroup,
  ToggleButton,
  FormControlLabel,
  Checkbox,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material'
import { createUserWithEmailAndPassword, deleteUser, User } from 'firebase/auth'

import toast from 'react-hot-toast'

import { auth, UserDataForSignUp } from 'features/authentication'
import { db } from 'services/firestore'
import * as React from 'react'
import Divider from '@mui/material/Divider'
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore'
import { FirebaseError } from 'firebase/app'
import { useNavigate } from 'react-router-dom'
import PrivacyAgreement from 'components/PrivacyAgreement'
import { getInfoVersion } from 'utils/getSidVer'
import { describeStudentId, parseStudentId } from 'utils/studentId'
import { isStudentIdTaken, writeStudentId } from 'features/authentication/services/studentRecords'

function SignUp() {
  const navigate = useNavigate()
  const infoVersion = getInfoVersion()

  const [values, setValues] = React.useState({
    email: '',
    password: '',
    name: '',
    sid: '',
    sex: true,
  })
  const [inputErrors, setInputErrors] = React.useState({
    email: false,
    password: false,
    name: false,
    sid: false,
  })
  const [submitting, setSubmitting] = React.useState(false)
  const studentId = parseStudentId(values.sid)

  const markError = (field: keyof typeof inputErrors) =>
    setInputErrors((prev) => ({ ...prev, [field]: true }))

  const newSignUp = async () => {
    const toastId = toast.loading('정보 확인 중이에요')
    const email = values.email.trim()
    const name = values.name.trim()

    if (!email) {
      markError('email')
      return toast.error('이메일을 적어 주세요', { id: toastId })
    }
    if (values.password.length < 6) {
      markError('password')
      return toast.error('비밀번호는 6자 이상이어야 해요', { id: toastId })
    }
    if (!studentId) {
      markError('sid')
      return toast.error('학번이 올바르지 않아요', { id: toastId })
    }
    if (!name) {
      markError('name')
      return toast.error('이름을 적어 주세요', { id: toastId })
    }
    if (termsAgreeDate === null) {
      return toast.error('개인정보 수집·이용에 미동의 시 가입할 수 없어요', { id: toastId })
    }

    setSubmitting(true)
    let createdUser: User | null = null
    try {
      toast.loading('중복 가입 검증 중이에요', { id: toastId })
      if (await isStudentIdTaken(studentId, infoVersion)) {
        markError('sid')
        toast.error('해당 학번에 이미 가입된 사람이 있어요', { id: toastId })
        return
      }

      toast.loading('회원가입 중이에요', { id: toastId })
      createdUser = (await createUserWithEmailAndPassword(auth, email, values.password)).user

      toast.loading('회원정보를 등록하고 있어요', { id: toastId })
      // Profile + 학번 claim in one batch; the rules reject it if the 학번 was taken meanwhile.
      const userRef = doc(db, 'user', createdUser.uid)
      const batch = writeBatch(db)
      const studentFields = writeStudentId(
        batch,
        userRef,
        createdUser.uid,
        studentId,
        infoVersion,
        'create',
      )
      const newUserData: UserDataForSignUp = {
        authority: ['student'],
        name,
        // Auth normalizes the address (lower-case); the rules compare against it.
        email: createdUser.email ?? email,
        sex: values.sex,
        agreedTermsAt: serverTimestamp(),
        ...studentFields,
      }
      batch.set(userRef, newUserData)
      await batch.commit()

      toast.success('가입에 성공했어요', { id: toastId })
      navigate('/')
    } catch (error: unknown) {
      // Don't leave a half-created account behind: it could sign in but has no profile.
      if (createdUser) await deleteUser(createdUser).catch(console.error)
      const message =
        error instanceof FirebaseError ? handleSignUpError(error.code, error.message) : null
      toast.error(message ?? '문제가 발생했어요. 잠시 후 다시 시도해주세요.', { id: toastId })
    } finally {
      setSubmitting(false)
    }
  }

  const handleSignUpError = (errorCode: string, errorMessage: string): string => {
    if (errorCode === 'auth/invalid-email') {
      markError('email')
      return '이메일이 잘못되었어요'
    } else if (errorCode === 'auth/weak-password') {
      markError('password')
      return '패스워드가 약해 가입할 수 없어요'
    } else if (errorCode === 'auth/email-already-in-use') {
      markError('email')
      return '이미 사용 중인 이메일이에요'
    } else {
      console.error(errorCode, errorMessage)
      return '문제가 발생했어요'
    }
  }

  const handleChange =
    (prop: keyof typeof inputErrors) =>
    (event: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
      const value =
        prop === 'sid' ? event.target.value.replace(/\D/g, '').slice(0, 4) : event.target.value
      setValues((prev) => ({ ...prev, [prop]: value }))
      setInputErrors((prev) => ({ ...prev, [prop]: false }))
    }
  const handleSexChange = (_event: React.MouseEvent<HTMLElement>, next: boolean | null) => {
    if (next !== null) setValues((prev) => ({ ...prev, sex: next }))
  }

  const [termsAgreeDate, setTermsAgreeDate] = React.useState<Date | null>(null)
  const handleTermsAgreeClick = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      setTermsDialogOpen(true)
    } else {
      setTermsAgreeDate(null)
    }
  }

  const [termsDialogOpen, setTermsDialogOpen] = React.useState<boolean>(false)
  const handleTermsDialogClose = () => {
    setTermsDialogOpen(false)
  }
  const handleTermsAgree = () => {
    const formatter = new Intl.DateTimeFormat('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false,
      timeZone: 'Asia/Seoul',
    })
    const now = new Date()
    const dateString = formatter.format(now)
    toast.success(dateString + '에 개인정보 수집·이용에 동의하셨습니다.', { duration: 5000 })
    setTermsDialogOpen(false)
    setTermsAgreeDate(now)
  }

  return (
    <Stack
      sx={{
        alignItems: 'center',
      }}
    >
      <Paper sx={{ width: '100%', maxWidth: 420 }}>
        <Stack
          sx={{
            alignItems: 'center',
          }}
        >
          <Stack spacing={1.5} sx={{ p: { xs: 3, sm: 5 }, width: '100%', boxSizing: 'border-box' }}>
            <Typography variant='h4' align='center'>
              신규 가입
            </Typography>
            <Divider />
            <TextField
              label='이메일'
              type='email'
              value={values.email}
              error={inputErrors.email}
              onChange={handleChange('email')}
            />
            <TextField
              label='패스워드'
              type='password'
              value={values.password}
              error={inputErrors.password}
              onChange={handleChange('password')}
            />
            <Stack direction='row' spacing={1} sx={{ alignItems: 'flex-start' }}>
              <TextField
                sx={{ flex: 1, minWidth: 0 }}
                label='학번'
                helperText={describeStudentId(values.sid)}
                slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 4 } }}
                value={values.sid}
                error={inputErrors.sid}
                onChange={handleChange('sid')}
              />
              <TextField
                sx={{ flex: 1, minWidth: 0 }}
                label='성명'
                value={values.name}
                error={inputErrors.name}
                onChange={handleChange('name')}
              />

              <ToggleButtonGroup
                color='primary'
                sx={{ height: 56, flexShrink: 0 }}
                value={values.sex}
                exclusive
                onChange={handleSexChange}
              >
                <ToggleButton value={true}>남</ToggleButton>
                <ToggleButton value={false}>여</ToggleButton>
              </ToggleButtonGroup>
            </Stack>
            <FormControlLabel
              sx={{ pl: -10 }}
              control={
                <Checkbox
                  checked={termsAgreeDate !== null}
                  onChange={handleTermsAgreeClick}
                  required
                />
              }
              label='개인정보 수집·이용에 동의합니다'
            />
            <Button variant='contained' onClick={() => newSignUp()} loading={submitting}>
              회원가입
            </Button>
            <Button onClick={() => navigate('/signin')}>로그인 화면으로</Button>
          </Stack>
        </Stack>
      </Paper>
      <Dialog open={termsDialogOpen} onClose={handleTermsDialogClose}>
        <DialogTitle>개인정보 수집·이용 동의 (필수)</DialogTitle>
        <DialogContent>
          <PrivacyAgreement />
        </DialogContent>
        <DialogActions>
          <Button variant='contained' onClick={handleTermsDialogClose}>
            거부
          </Button>
          <Button onClick={handleTermsAgree}>동의</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

export default SignUp
