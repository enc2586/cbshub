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

const NOTICE_ID = 'notice-2026-12-music-search'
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
        안녕하세요, CBSHUB를 만든 충북과학고 33기 <b>최홍제</b>입니다.
        <br />
        12월 1일부터 기상음악 검색이 되지 않아 신청을 못 하게 해드려 정말 죄송합니다.
      </Typography>

      <Divider />

      <Section title='왜 이런 일이 생겼나요?'>
        곡 검색에 쓰던 음악 서비스 Last.fm이 12월 1일부터 정책을 바꿔, <b>유료(Pro) 구독</b>을 한
        계정만 검색 기능을 쓸 수 있게 되었어요. 그래서 CBSHUB의 검색 요청이 모두 거절됐어요.
      </Section>

      <Section title='어떻게 해결했나요?'>
        무료로 쓸 수 있는 <b>iTunes(Apple) 음악 검색</b>으로 바꿨어요. 이제 다시 정상적으로 검색하고
        신청할 수 있어요.
      </Section>

      <Section title='함께 바뀐 점'>
        <Box component='ul' sx={{ m: 0, pl: 2.5 }}>
          <li>검색 결과에 앨범 커버가 보여요</li>
          <li>찾는 곡이 없으면 제목·가수를 직접 입력할 수 있어요</li>
          <li>내 신청곡이 며칠째에 재생될지 바로 보여요</li>
          <li>긴 목록도 페이지와 함께 자연스럽게 스크롤돼요</li>
        </Box>
        <Typography variant='body2' sx={{ mt: 1, color: 'text.disabled' }}>
          일부 국내 곡은 영문 제목으로 나올 수 있어요. (예: 밤편지 → Through the Night)
        </Typography>
      </Section>

      <Section title='문의'>
        문제가 생기면 언제든{' '}
        <Link href={`mailto:${CONTACT_EMAIL}`} sx={{ fontWeight: 700, wordBreak: 'break-all' }}>
          {CONTACT_EMAIL}
        </Link>
        으로 연락 부탁드려요. 사이트 맨 아래에서도 볼 수 있어요.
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
