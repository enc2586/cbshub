import { Button, Link, Paper, Stack, Typography } from '@mui/material'
import { signOut } from 'firebase/auth'
import { CONTACT_EMAIL } from 'data/contact'
import { auth } from '../services/auth'

/** Signed in, but the account has no user document (sign-up was interrupted). */
function MissingProfile() {
  return (
    <Stack sx={{ alignItems: 'center', mt: 6, px: 2 }}>
      <Paper sx={{ p: 3, maxWidth: 400, width: '100%', borderRadius: 3 }}>
        <Stack spacing={2}>
          <Typography variant='h6'>회원정보를 찾을 수 없어요</Typography>
          <Typography variant='body2' sx={{ color: 'text.secondary' }}>
            가입 도중 문제가 생긴 계정이에요.{' '}
            <Link href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</Link>로 가입한 이메일과 함께
            문의해주세요.
          </Typography>
          <Button variant='contained' onClick={() => signOut(auth)}>
            로그아웃
          </Button>
        </Stack>
      </Paper>
    </Stack>
  )
}

export default MissingProfile
