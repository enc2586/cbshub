import * as React from 'react'
import toast from 'react-hot-toast'

import { FirebaseError } from 'firebase/app'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from 'features/authentication'

import AccountCircleIcon from '@mui/icons-material/AccountCircle'
import PasswordIcon from '@mui/icons-material/Password'
import { Stack, Typography, TextField, Button, Paper, Divider, Alert } from '@mui/material'
import { useLocation, useNavigate } from 'react-router-dom'

type RedirectTarget = { pathname?: string; search?: string; hash?: string }

function SignIn() {
  const navigate = useNavigate()
  const state = useLocation().state as { from?: RedirectTarget } | null

  React.useEffect(() => {
    if (state?.from !== undefined) {
      toast('로그인해야 마저 계속할 수 있어요', { id: 'signInToKeepGoing' })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [isSigningIn, setSigningIn] = React.useState(false)
  const [accountLocked, setAccountLocked] = React.useState(false)

  const [values, setValues] = React.useState({
    email: '',
    password: '',
  })
  const handleChange =
    (prop: string) => (event: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
      setValues({
        ...values,
        [prop]: event.target.value,
      })
    }

  const handleSignInError = (errorCode: string, errorMessage: string): string => {
    if (errorCode === 'auth/invalid-credential' || errorCode === 'auth/wrong-password') {
      // With email enumeration protection on, Firebase reports both a wrong password and an
      // unknown email as `auth/invalid-credential`.
      return '이메일 또는 패스워드가 올바르지 않아요'
    } else if (errorCode === 'auth/user-not-found') {
      return '가입되지 않은 이메일에요'
    } else if (errorCode === 'auth/invalid-email') {
      return '이메일 형식이 올바르지 않아요'
    } else if (errorCode === 'auth/too-many-requests') {
      setAccountLocked(true)
      return '계정이 일시적으로 잠겼습니다'
    } else {
      console.error(errorCode)
      console.error(errorMessage)
      return '문제가 발생했어요'
    }
  }

  const handleSignIn = async () => {
    // Enter in a field submits the form even though the button is disabled.
    if (isSigningIn || accountLocked) return
    const signInToastId = toast.loading('로그인하는 중')
    setSigningIn(true)
    try {
      await signInWithEmailAndPassword(auth, values.email, values.password)
      toast.success('로그인했어요', { id: signInToastId })

      const from = state?.from
      if (from?.pathname) {
        navigate(
          { pathname: from.pathname, search: from.search ?? '', hash: from.hash ?? '' },
          { replace: true },
        )
      } else {
        navigate('/', { replace: true })
      }
    } catch (error) {
      const errorCode = error instanceof FirebaseError ? error.code : ''
      const errorMessage = error instanceof Error ? error.message : String(error)

      toast.error(handleSignInError(errorCode, errorMessage), { id: signInToastId })
    } finally {
      setSigningIn(false)
    }
  }

  return (
    <Stack
      sx={{
        alignItems: 'center',
      }}
    >
      <Paper sx={{ width: '400px' }}>
        <Stack
          sx={{
            alignItems: 'center',
          }}
        >
          <Stack
            component='form'
            noValidate
            onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
              e.preventDefault()
              handleSignIn()
            }}
            spacing={1}
            sx={{ p: 2, width: '300px' }}
          >
            <Typography variant='h4' align='center'>
              로그인
            </Typography>
            <Divider />
            {accountLocked ? <Alert severity='error'>계정이 일시적으로 잠겼습니다</Alert> : null}

            <Stack
              direction='row'
              sx={{
                alignItems: 'center',
                width: '100%',
              }}
            >
              <AccountCircleIcon sx={{ color: 'action.active', mt: 2, mr: 1 }} />
              <TextField
                label='이메일'
                type='email'
                autoComplete='email'
                disabled={isSigningIn}
                fullWidth
                value={values.email}
                onChange={handleChange('email')}
              />
            </Stack>
            <Stack
              direction='row'
              sx={{
                alignItems: 'center',
                width: '100%',
              }}
            >
              <PasswordIcon sx={{ color: 'action.active', mt: 2, mr: 1 }} />
              <TextField
                label='패스워드'
                type='password'
                autoComplete='current-password'
                disabled={isSigningIn}
                fullWidth
                value={values.password}
                onChange={handleChange('password')}
              />
            </Stack>
            <Button type='submit' variant='contained' disabled={isSigningIn || accountLocked}>
              로그인{state?.from !== undefined ? '해 계속하기' : null}
            </Button>
            <Stack
              direction='row'
              divider={<Divider orientation='vertical' flexItem />}
              sx={{
                justifyContent: 'space-between',
              }}
            >
              <Button onClick={() => navigate('/signup')} sx={{ width: '50%' }}>
                신규 가입
              </Button>
              <Button onClick={() => navigate('/passwordreset')} sx={{ width: '50%' }}>
                패스워드 재설정
              </Button>
            </Stack>
          </Stack>
        </Stack>
      </Paper>
    </Stack>
  )
}

export default SignIn
