import * as React from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Link,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import { Campaign as CampaignIcon } from '@mui/icons-material'
import store from 'store2'
import { CONTACT_EMAIL } from 'data/contact'

// Bumped whenever a section is added (privacy policy, handover), so people who closed it see it again.
const NOTICE_ID = 'notice-2026-12-music-search-v3'
// Shown for two weeks after the fix ships.
const NOTICE_UNTIL = new Date('2027-01-03T00:00:00+09:00')

const safeGet = (key: string) => {
  try {
    return store.get(key)
  } catch {
    return null
  }
}
const closedThisSession = () => {
  try {
    return sessionStorage.getItem(NOTICE_ID) === '1'
  } catch {
    return false
  }
}
const safeSet = (key: string, value: unknown) => {
  try {
    store.set(key, value)
  } catch {
    // Private mode / storage disabled: the notice simply shows again next visit.
  }
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box>
      <Typography variant='subtitle1' component='h3' sx={{ fontWeight: 700, mb: 0.5 }}>
        {title}
      </Typography>
      <Typography component='div' variant='body1' sx={{ color: 'text.secondary', lineHeight: 1.7 }}>
        {children}
      </Typography>
    </Box>
  )
}

export function NoticeContent() {
  return (
    <Stack spacing={2.5}>
      <Typography sx={{ lineHeight: 1.7 }}>
        안녕하세요. CBSHUB를 만든 충북과학고 33기 <b>최홍제</b>입니다.
        <br />
        12월 1일부터 기상음악 검색이 되지 않아 신청을 할 수 없었습니다. 그동안 CBSHUB에 신경을 쓰지
        못해 대응이 늦었습니다. 불편을 드려 죄송합니다.
      </Typography>

      <Divider />

      <Section title='원인'>
        곡 검색에 쓰던 Last.fm이 12월 1일부터 검색 기능을 <b>유료(Pro) 구독자</b>에게만 열면서
        CBSHUB의 검색 요청이 모두 막혔습니다.
      </Section>

      <Section title='해결'>
        무료로 쓸 수 있는 <b>iTunes(Apple) 음악 검색</b>으로 바꿨습니다. 지금은 정상적으로 검색하고
        신청할 수 있습니다.
      </Section>

      <Section title='함께 바뀐 점'>
        <Box component='ul' sx={{ m: 0, pl: 2.5 }}>
          <li>검색 결과에 앨범 커버와 곡 길이가 나옵니다.</li>
          <li>검색되지 않는 곡은 직접 입력할 수 있습니다.</li>
          <li>내 신청곡이 언제 재생될지 바로 보입니다.</li>
          <li>일부 국내 곡은 영문 제목으로 나옵니다. (예: 밤편지 → Through the Night)</li>
        </Box>
      </Section>

      <Section title='개인정보처리방침 변경 (12월 27일부터)'>
        <Box component='ul' sx={{ m: 0, pl: 2.5 }}>
          <li>
            1년 동안 접속하지 않은 계정은 그다음 달 1일에 <b>따로 알림 없이</b> 자동으로 탈퇴
            처리됩니다. 첫 정리는 2027년 1월 1일입니다.
          </li>
          <li>계정을 지키려면 그 전에 한 번 로그인하면 됩니다.</li>
          <li>오른쪽 위 프로필 → 내 정보에서 회원정보를 고치거나 직접 탈퇴할 수 있습니다.</li>
        </Box>
      </Section>

      <Section title='운영 이관'>
        CBSHUB의 인프라와 관리 권한을 이어받아 운영하고 싶은 분은{' '}
        <Link href={`mailto:${CONTACT_EMAIL}`} sx={{ fontWeight: 700, wordBreak: 'break-all' }}>
          {CONTACT_EMAIL}
        </Link>
        로 이메일 부탁드립니다.
      </Section>

      <Section title='문의'>
        문제가 생기면 언제든{' '}
        <Link href={`mailto:${CONTACT_EMAIL}`} sx={{ fontWeight: 700, wordBreak: 'break-all' }}>
          {CONTACT_EMAIL}
        </Link>
        로 연락 부탁드립니다.
      </Section>
    </Stack>
  )
}

function Notice() {
  const theme = useTheme()
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'))
  const [open, setOpen] = React.useState(false)

  React.useEffect(() => {
    if (new Date() < NOTICE_UNTIL && safeGet(NOTICE_ID) !== true && !closedThisSession()) {
      setOpen(true)
    }
  }, [])

  // "닫기" hides it for this browser session; "다시 보지 않기" hides it for good.
  const close = () => {
    try {
      sessionStorage.setItem(NOTICE_ID, '1')
    } catch {
      // ignore
    }
    setOpen(false)
  }

  const dismissForever = () => {
    safeSet(NOTICE_ID, true)
    setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      fullScreen={isPhone}
      fullWidth
      maxWidth='sm'
      scroll='paper'
      aria-labelledby='notice-title'
    >
      <DialogTitle id='notice-title' sx={{ pb: 1 }}>
        <Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
          <CampaignIcon color='primary' />
          <span>기상음악 검색 복구 안내</span>
        </Stack>
        <Typography variant='caption' sx={{ color: 'text.secondary' }}>
          2026년 12월
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        <NoticeContent />
      </DialogContent>
      <DialogActions
        sx={{
          px: 2,
          py: 1.5,
          gap: 1,
          pb: isPhone ? 'calc(12px + env(safe-area-inset-bottom))' : 1.5,
        }}
      >
        <Button onClick={dismissForever} color='inherit' size='large' fullWidth={isPhone}>
          다시 보지 않기
        </Button>
        <Button onClick={close} variant='contained' size='large' fullWidth={isPhone} autoFocus>
          닫기
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default Notice
