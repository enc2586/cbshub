import * as React from 'react'
import {
  Alert,
  Badge,
  Box,
  Button,
  Chip,
  Grid,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import {
  AdminPanelSettings as AdminIcon,
  LibraryMusic as LibraryMusicIcon,
} from '@mui/icons-material'

import { Dormitory } from 'types/dormitories'
import {
  CensoredMusic,
  DailyLimit,
  PlayedMusic,
  QueuedMusic,
  SearchedMusic,
} from '../types/reveille'
import { isSameMusic } from '../services/musicSearch'
import {
  ScheduledMusic,
  dayShortLabel,
  describeLimit,
  estimateDayFor,
  scheduleQueue,
} from '../utils/schedule'
import DormitoryToggle, { dormitoryFullNames, dormitoryNames } from './DormitoryToggle'
import MusicSearch, { MusicSearchHandle } from './MusicSearch'
import ApplyDialog from './ApplyDialog'
import ManualEntryDialog from './ManualEntryDialog'
import QueueList from './QueueList'
import HistoryList from './HistoryList'

type ByDormitory<T> = Record<Dormitory, T[]>

export type ReveilleBoardProps = {
  dormitory: Dormitory
  onDormitoryChange: (dormitory: Dormitory) => void
  queues: ByDormitory<QueuedMusic>
  played: ByDormitory<PlayedMusic>
  censored: ByDormitory<CensoredMusic>
  loading?: { queue?: boolean; played?: boolean; censored?: boolean }
  limits: Record<Dormitory, DailyLimit>
  maxSongSeconds?: number | null
  currentUid?: string
  maxApplies: number
  banDueDate: Date | null
  canManage: boolean
  onOpenManage: () => void
  onApply: (dormitory: Dormitory, music: SearchedMusic) => Promise<void>
  onRemove: (dormitory: Dormitory, music: ScheduledMusic) => Promise<void>
  search?: (query: string, signal?: AbortSignal) => Promise<SearchedMusic[]>
}

type TabKey = 'queue' | 'played' | 'censored'

const banFormatter = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  timeZone: 'Asia/Seoul',
})

function ReveilleBoard({
  dormitory,
  onDormitoryChange,
  queues,
  played,
  censored,
  loading = {},
  limits,
  maxSongSeconds,
  currentUid,
  maxApplies,
  banDueDate,
  canManage,
  onOpenManage,
  onApply,
  onRemove,
  search,
}: ReveilleBoardProps) {
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))
  const searchRef = React.useRef<MusicSearchHandle>(null)
  const tabsRef = React.useRef<HTMLDivElement>(null)

  const [tab, setTab] = React.useState<TabKey>('queue')
  const [selected, setSelected] = React.useState<SearchedMusic | null>(null)
  const [manualOpen, setManualOpen] = React.useState(false)
  const [manualTitle, setManualTitle] = React.useState('')

  const scheduled = React.useMemo(
    () => scheduleQueue(queues[dormitory], limits[dormitory]),
    [queues, dormitory, limits],
  )

  // Applies count across both dormitories (same rule as before).
  const myQueued = React.useMemo(() => {
    if (!currentUid) return []
    return (Object.keys(queues) as Dormitory[]).flatMap((dorm) =>
      scheduleQueue(queues[dorm], limits[dorm])
        .filter((music) => music.user === currentUid)
        .map((music) => ({ ...music, dormitory: dorm })),
    )
  }, [queues, limits, currentUid])

  const remaining = Math.max(0, maxApplies - myQueued.length)
  const duplicate = selected
    ? scheduled.find((m) => isSameMusic({ name: m.title, artist: m.artist }, selected))
    : undefined
  const estimatedDay = estimateDayFor(
    queues[dormitory],
    limits[dormitory],
    selected?.durationMs ? Math.round(selected.durationMs / 1000) : undefined,
  )

  const handleConfirm = async (music: SearchedMusic) => {
    await onApply(dormitory, music)
    setSelected(null)
    searchRef.current?.reset()
    setTab('queue')
    if (!isDesktop) tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const statusCard = (
    <Paper sx={{ p: 2, borderRadius: 3, flexShrink: 0 }}>
      <Stack spacing={2}>
        <Stack
          direction='row'
          sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
        >
          <Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
            <LibraryMusicIcon color='primary' />
            <Typography variant='h5' component='h1'>
              기상음악
            </Typography>
          </Stack>
          <DormitoryToggle value={dormitory} onChange={onDormitoryChange} />
        </Stack>

        {banDueDate && (
          <Alert severity='error'>
            {banFormatter.format(banDueDate)}까지 신청이 제한돼요. 검열된 곡 탭에서 사유를 확인할 수
            있어요.
          </Alert>
        )}

        <Box>
          <Stack direction='row' sx={{ justifyContent: 'space-between', mb: 0.75 }}>
            <Typography variant='body2' sx={{ fontWeight: 600 }}>
              내 신청곡
            </Typography>
            <Typography variant='body2' sx={{ color: 'text.secondary' }}>
              <b>{myQueued.length}</b> / {maxApplies}곡
            </Typography>
          </Stack>
          <LinearProgress
            variant='determinate'
            value={Math.min(100, (myQueued.length / Math.max(1, maxApplies)) * 100)}
            color={remaining === 0 ? 'warning' : 'primary'}
            sx={{ height: 6, borderRadius: 3 }}
          />
          {myQueued.length > 0 ? (
            <List dense disablePadding sx={{ mt: 1 }}>
              {myQueued.map((music) => (
                <ListItem key={music.id} disableGutters sx={{ py: 0.25 }}>
                  <ListItemText
                    primary={music.title}
                    secondary={music.artist}
                    slotProps={{
                      primary: { noWrap: true, sx: { fontWeight: 600 } },
                      secondary: { noWrap: true },
                    }}
                  />
                  <Chip
                    size='small'
                    variant='outlined'
                    color={music.day === 0 ? 'success' : 'default'}
                    label={`${dormitoryNames[music.dormitory]} · ${dayShortLabel(music.day)}`}
                    sx={{ ml: 1, flexShrink: 0 }}
                  />
                </ListItem>
              ))}
            </List>
          ) : (
            <Typography variant='body2' sx={{ color: 'text.secondary', mt: 1 }}>
              신청한 곡이 없어요.
            </Typography>
          )}
        </Box>

        {canManage && (
          <Button
            variant='outlined'
            color='error'
            startIcon={<AdminIcon />}
            onClick={onOpenManage}
            fullWidth
          >
            관리 패널 열기
          </Button>
        )}
      </Stack>
    </Paper>
  )

  const searchCard = (
    <Paper
      sx={{
        p: 2,
        borderRadius: 3,
        display: 'flex',
        flexDirection: 'column',
        flex: { md: '0 1 auto' },
        minHeight: 0,
      }}
    >
      <Typography variant='h6' component='h2' sx={{ mb: 1.5 }}>
        신청하기
      </Typography>
      {banDueDate ? (
        <Typography variant='body2' sx={{ color: 'text.secondary' }}>
          신청 제한 기간에는 검색할 수 없어요.
        </Typography>
      ) : (
        <MusicSearch
          ref={searchRef}
          search={search}
          fillHeight={isDesktop}
          maxSongSeconds={maxSongSeconds}
          onSelect={setSelected}
          onManualEntry={(title) => {
            setManualTitle(title)
            setManualOpen(true)
          }}
        />
      )}
    </Paper>
  )

  const counts: Record<TabKey, number> = {
    queue: scheduled.length,
    played: played[dormitory].length,
    censored: censored[dormitory].length,
  }

  const listCard = (
    <Paper ref={tabsRef} sx={{ borderRadius: 3, scrollMarginTop: 8 }}>
      <Tabs
        value={tab}
        onChange={(_, next: TabKey) => setTab(next)}
        variant='fullWidth'
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 2,
          bgcolor: 'background.paper',
          backgroundImage: 'inherit',
          borderBottom: 1,
          borderColor: 'divider',
          borderRadius: '12px 12px 0 0',
        }}
      >
        <Tab value='queue' label={<TabLabel label='대기열' count={counts.queue} />} />
        <Tab value='played' label={<TabLabel label='재생됨' />} />
        <Tab value='censored' label={<TabLabel label='검열됨' count={counts.censored} />} />
      </Tabs>
      {tab === 'queue' && (
        <>
          <Typography
            variant='caption'
            sx={{ display: 'block', px: 2, pt: 1.5, pb: 0.5, color: 'text.secondary' }}
          >
            하루 {describeLimit(limits[dormitory])} 기준 예상 · 매일 07:00 재생
          </Typography>
          <QueueList
            scheduled={scheduled}
            currentUid={currentUid}
            loading={loading.queue}
            onRemove={(music) => onRemove(dormitory, music)}
          />
        </>
      )}
      {tab === 'played' && (
        <HistoryList kind='played' items={played[dormitory]} loading={loading.played} />
      )}
      {tab === 'censored' && (
        <HistoryList kind='censored' items={censored[dormitory]} loading={loading.censored} />
      )}
    </Paper>
  )

  return (
    <>
      <Grid container spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Grid
          size={{ xs: 12, md: 5 }}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            minWidth: 0,
            // Desktop: the left column stays in view; long search results scroll inside it.
            position: { md: 'sticky' },
            top: { md: 16 },
            maxHeight: { md: 'calc(100vh - 32px)' },
          }}
        >
          {statusCard}
          {searchCard}
        </Grid>
        <Grid size={{ xs: 12, md: 7 }} sx={{ minWidth: 0 }}>
          {listCard}
        </Grid>
      </Grid>

      <ApplyDialog
        music={selected}
        dormitoryName={dormitoryFullNames[dormitory]}
        maxSongSeconds={maxSongSeconds}
        remaining={remaining}
        maxApplies={maxApplies}
        estimatedDay={estimatedDay}
        duplicate={duplicate}
        onConfirm={handleConfirm}
        onClose={() => setSelected(null)}
      />
      <ManualEntryDialog
        open={manualOpen}
        initialTitle={manualTitle}
        onClose={() => setManualOpen(false)}
        onSubmit={(music) => {
          setManualOpen(false)
          setSelected(music)
        }}
      />
    </>
  )
}

function TabLabel({ label, count }: { label: string; count?: number }) {
  if (!count) return <span>{label}</span>
  return (
    <Badge
      badgeContent={count}
      color='primary'
      max={99}
      sx={{ '& .MuiBadge-badge': { right: -14, top: 10 } }}
    >
      <span>{label}</span>
    </Badge>
  )
}

export default ReveilleBoard
