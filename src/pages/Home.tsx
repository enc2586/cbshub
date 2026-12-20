import * as React from 'react'
import { useNavigate } from 'react-router-dom'

import { Box, Button, Chip, Grid, Paper, Stack, Typography } from '@mui/material'
import {
  AdminPanelSettings as AdminPanelSettingsIcon,
  AutoStories as AutoStoriesIcon,
  Event as EventIcon,
  Home as HomeIcon,
  LibraryMusic as LibraryMusicIcon,
  ListAlt as ListAltIcon,
  Login as LoginIcon,
  ManageAccounts as ManageAccountsIcon,
  OpenInNew as OpenInNewIcon,
  PersonAdd as PersonAddIcon,
  Restaurant as RestaurantIcon,
  School as SchoolIcon,
} from '@mui/icons-material'

import { useAuth, useUserData } from 'features/authentication'
import { dormitoryFullNames } from 'features/reveille/components/DormitoryToggle'
import ReveillePreviewCard, {
  HOME_QUEUE_PREVIEW_LIMIT,
} from 'features/reveille/components/ReveillePreviewCard'
import useReveilleConfig from 'features/reveille/hooks/useReveilleConfig'
import useReveilleQueue from 'features/reveille/hooks/useReveilleQueue'
import { getDefaultDormitory } from 'features/reveille/utils/dormitory'
import { getDailyLimits } from 'features/reveille/utils/schedule'
import { Dormitory } from 'types/dormitories'
import { formatStudentId, PERMANENT_STUDENT_ID } from 'utils/studentId'

const SCHOOL_LINKS = [
  {
    label: '학생관리시스템',
    href: 'https://cbsh.edu-set.com/',
    icon: <SchoolIcon fontSize='small' />,
  },
  {
    label: '급식 일정',
    href: 'https://school.cbe.go.kr/cbs-h/M01050705/',
    icon: <RestaurantIcon fontSize='small' />,
  },
  {
    label: '학생시간표',
    href: 'http://xn--s39aj90b0nb2xw6xh.kr/',
    icon: <ListAltIcon fontSize='small' />,
  },
  {
    label: '학사일정',
    href: 'https://school.cbe.go.kr/cbs-h/M010407/',
    icon: <EventIcon fontSize='small' />,
  },
  {
    label: '학교 홈페이지',
    href: 'https://school.cbe.go.kr/cbs-h',
    icon: <HomeIcon fontSize='small' />,
  },
] as const

function Home() {
  const navigate = useNavigate()
  const user = useAuth()
  const userData = useUserData()
  const queue = useReveilleQueue({
    max: HOME_QUEUE_PREVIEW_LIMIT,
    enabled: user !== undefined,
  })
  const config = useReveilleConfig(Boolean(user))

  const [dormitory, setDormitory] = React.useState<Dormitory>('sareum')
  const dormitoryTouched = React.useRef(false)
  React.useEffect(() => {
    if (userData && !dormitoryTouched.current) setDormitory(getDefaultDormitory(userData))
  }, [userData])

  const canManage = Boolean(
    userData?.authority?.some((a) => a === 'reveilleManager' || a === 'administrator'),
  )
  const dailyLimits = React.useMemo(() => (config ? getDailyLimits(config) : undefined), [config])

  const userSummary = React.useMemo(() => {
    if (!userData) return ''
    const sid = formatStudentId(userData)
    return [
      sid && sid !== PERMANENT_STUDENT_ID ? sid : null,
      dormitoryFullNames[getDefaultDormitory(userData)],
    ]
      .filter(Boolean)
      .join(' · ')
  }, [userData])

  return (
    <Grid container spacing={2} sx={{ alignItems: 'flex-start' }}>
      <Grid size={{ xs: 12, md: 7 }} sx={{ minWidth: 0 }}>
        <ReveillePreviewCard
          dormitory={dormitory}
          onDormitoryChange={(next) => {
            dormitoryTouched.current = true
            setDormitory(next)
          }}
          items={queue.data[dormitory]}
          loading={user === undefined || queue.loading}
          error={queue.error}
          limit={user ? dailyLimits?.[dormitory] : undefined}
          currentUid={user?.uid}
          signedIn={Boolean(user)}
          onOpenReveille={() => navigate('/reveille')}
          onSignIn={() => navigate('/signin', { state: { from: { pathname: '/reveille' } } })}
        />
      </Grid>

      <Grid size={{ xs: 12, md: 5 }} sx={{ minWidth: 0 }}>
        <Stack spacing={2}>
          <Paper sx={{ p: 2.5, borderRadius: 3 }}>
            <Stack spacing={2}>
              {user && userData ? (
                <>
                  <Stack
                    direction='row'
                    spacing={1}
                    sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}
                  >
                    <Box>
                      <Typography variant='h6'>{userData.name}님</Typography>
                      <Typography variant='caption' sx={{ color: 'text.secondary' }}>
                        {userSummary}
                      </Typography>
                    </Box>
                    {canManage && (
                      <Chip label='관리자' size='small' color='error' variant='outlined' />
                    )}
                  </Stack>

                  <Button
                    size='large'
                    variant='contained'
                    fullWidth
                    startIcon={<LibraryMusicIcon />}
                    onClick={() => navigate('/reveille')}
                  >
                    기상음악 신청하기
                  </Button>

                  {canManage && (
                    <Button
                      variant='outlined'
                      color='error'
                      fullWidth
                      startIcon={<AdminPanelSettingsIcon />}
                      onClick={() => navigate('/reveille/manage')}
                    >
                      기상음악 관리 패널
                    </Button>
                  )}

                  <Stack direction='row' spacing={1}>
                    <Button
                      variant='outlined'
                      fullWidth
                      startIcon={<ManageAccountsIcon />}
                      onClick={() => navigate('/account')}
                    >
                      내 정보
                    </Button>
                    <Button
                      variant='outlined'
                      fullWidth
                      startIcon={<AutoStoriesIcon />}
                      onClick={() => navigate('/introduction')}
                    >
                      서비스 소개
                    </Button>
                  </Stack>
                </>
              ) : (
                <>
                  <Box>
                    <Typography variant='h6'>기상음악 신청</Typography>
                    <Typography variant='body2' sx={{ color: 'text.secondary', mt: 0.5 }}>
                      사름·청운학사 기상음악을 검색하고 신청하세요. 매일 07:00에 재생돼요.
                    </Typography>
                  </Box>

                  {user === null ? (
                    <Button
                      size='large'
                      variant='contained'
                      fullWidth
                      startIcon={<LoginIcon />}
                      onClick={() =>
                        navigate('/signin', { state: { from: { pathname: '/reveille' } } })
                      }
                    >
                      로그인하고 신청하기
                    </Button>
                  ) : (
                    <Button
                      size='large'
                      variant='contained'
                      fullWidth
                      startIcon={<LibraryMusicIcon />}
                      onClick={() => navigate('/reveille')}
                    >
                      기상음악 바로가기
                    </Button>
                  )}

                  <Stack direction='row' spacing={1}>
                    {user === null && (
                      <Button
                        variant='outlined'
                        fullWidth
                        startIcon={<PersonAddIcon />}
                        onClick={() => navigate('/signup')}
                      >
                        회원가입
                      </Button>
                    )}
                    <Button
                      variant='outlined'
                      fullWidth
                      startIcon={<AutoStoriesIcon />}
                      onClick={() => navigate('/introduction')}
                    >
                      서비스 소개
                    </Button>
                  </Stack>
                </>
              )}
            </Stack>
          </Paper>

          <Paper sx={{ p: 2.5, borderRadius: 3 }}>
            <Stack spacing={1.5}>
              <Typography variant='h6'>교내 생활 바로가기</Typography>
              <Grid container spacing={1.25} columns={{ xs: 1, sm: 2 }}>
                {SCHOOL_LINKS.map((link, index) => (
                  <Grid
                    key={link.href}
                    size={index === SCHOOL_LINKS.length - 1 ? { xs: 1, sm: 2 } : 1}
                  >
                    <Button
                      component='a'
                      href={link.href}
                      target='_blank'
                      rel='noreferrer'
                      variant='outlined'
                      color='inherit'
                      fullWidth
                      sx={{
                        py: 1.25,
                        px: 1.5,
                        justifyContent: 'space-between',
                        borderColor: 'divider',
                      }}
                    >
                      <Stack direction='row' spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
                        {link.icon}
                        <Typography component='span' variant='body2' noWrap sx={{ fontWeight: 600 }}>
                          {link.label}
                        </Typography>
                      </Stack>
                      <OpenInNewIcon fontSize='small' sx={{ color: 'text.secondary', ml: 1 }} />
                    </Button>
                  </Grid>
                ))}
              </Grid>
            </Stack>
          </Paper>
        </Stack>
      </Grid>
    </Grid>
  )
}

export default Home
