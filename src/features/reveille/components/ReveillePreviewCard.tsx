import {
  alpha,
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListSubheader,
  Paper,
  Stack,
  Typography,
} from '@mui/material'
import {
  ArrowForward as ArrowForwardIcon,
  LibraryMusic as LibraryMusicIcon,
  QueueMusic as QueueMusicIcon,
} from '@mui/icons-material'

import { Dormitory } from 'types/dormitories'
import { DailyLimit, QueuedMusic } from '../types/reveille'
import {
  dayLabel,
  describeLimit,
  formatDuration,
  groupByDay,
  groupSummary,
  scheduleQueue,
} from '../utils/schedule'
import DormitoryToggle, { dormitoryFullNames } from './DormitoryToggle'
import { EmptyState, ListSkeleton } from './QueueList'

export const HOME_QUEUE_PREVIEW_LIMIT = 8

export type ReveillePreviewCardProps = {
  dormitory: Dormitory
  onDormitoryChange: (dormitory: Dormitory) => void
  items: QueuedMusic[]
  loading?: boolean
  error?: Error | null
  /** Daily limit from reveille/configuration; only provided when signed in. */
  limit?: DailyLimit
  currentUid?: string
  signedIn: boolean
  onOpenReveille: () => void
  onSignIn: () => void
}

function SongRow({
  position,
  music,
  mine,
}: {
  position: number
  music: QueuedMusic
  mine: boolean
}) {
  return (
    <ListItem
      sx={(theme) => ({
        px: 2.5,
        ...(mine && {
          bgcolor: alpha(theme.palette.primary.main, 0.12),
          borderLeft: `3px solid ${theme.palette.primary.main}`,
          pl: 'calc(20px - 3px)',
        }),
      })}
    >
      <Typography
        variant='body2'
        sx={{ width: 28, flexShrink: 0, color: 'text.disabled', fontWeight: 600 }}
      >
        {position}
      </Typography>
      <ListItemText
        primary={
          <Stack direction='row' spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
            <Typography noWrap sx={{ fontWeight: 600, minWidth: 0 }}>
              {music.title}
            </Typography>
            {mine && <Chip label='내 신청' size='small' color='primary' />}
          </Stack>
        }
        secondary={
          music.duration ? `${music.artist} · ${formatDuration(music.duration)}` : music.artist
        }
        slotProps={{ secondary: { noWrap: true } }}
      />
    </ListItem>
  )
}

function ReveillePreviewCard({
  dormitory,
  onDormitoryChange,
  items,
  loading,
  error,
  limit,
  currentUid,
  signedIn,
  onOpenReveille,
  onSignIn,
}: ReveillePreviewCardProps) {
  const previewItems = items.slice(0, HOME_QUEUE_PREVIEW_LIMIT)
  const truncated = previewItems.length >= HOME_QUEUE_PREVIEW_LIMIT
  const subtitle = limit
    ? `${dormitoryFullNames[dormitory]} · 하루 ${describeLimit(limit)} 기준 · 매일 07:00 재생`
    : `${dormitoryFullNames[dormitory]} · 매일 07:00 재생 · 상위 ${HOME_QUEUE_PREVIEW_LIMIT}곡 미리보기`

  let body: React.ReactNode
  if (loading) {
    body = <ListSkeleton rows={5} />
  } else if (error) {
    body = (
      <Box sx={{ px: 2.5, py: 2 }}>
        <Alert severity='info'>
          기상음악 대기열을 불러오지 못했어요.
          {!signedIn && ' 로그인 후 기상음악 페이지에서 확인할 수 있어요.'}
        </Alert>
      </Box>
    )
  } else if (previewItems.length === 0) {
    body = (
      <EmptyState
        icon={<QueueMusicIcon />}
        title='대기열이 비어 있어요'
        description='첫 번째 기상음악을 신청해보세요!'
      />
    )
  } else if (limit) {
    const groups = groupByDay(scheduleQueue(previewItems, limit))
    body = (
      <List disablePadding sx={{ pb: 1 }}>
        {groups.map(({ day, items: groupItems }, groupIndex) => (
          <li key={day}>
            <Box component='ul' sx={{ p: 0, m: 0, listStyle: 'none' }}>
              <ListSubheader
                disableSticky
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  lineHeight: '36px',
                  px: 2.5,
                  fontWeight: 700,
                  bgcolor: 'background.paper',
                  backgroundImage: 'inherit',
                  borderBottom: 1,
                  borderColor: 'divider',
                }}
              >
                <span>{dayLabel(day)}</span>
                {!(truncated && groupIndex === groups.length - 1) && (
                  <Typography component='span' variant='caption' sx={{ color: 'text.secondary' }}>
                    {groupSummary(groupItems)}
                  </Typography>
                )}
              </ListSubheader>
              {groupItems.map((music) => (
                <SongRow
                  key={music.id}
                  position={music.position + 1}
                  music={music}
                  mine={Boolean(currentUid) && music.user === currentUid}
                />
              ))}
            </Box>
          </li>
        ))}
      </List>
    )
  } else {
    body = (
      <List disablePadding sx={{ pb: 1 }}>
        {previewItems.map((music, index) => (
          <SongRow key={music.id} position={index + 1} music={music} mine={false} />
        ))}
      </List>
    )
  }

  return (
    <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
      <Box sx={{ px: 2.5, pt: 2.5, pb: 1.5 }}>
        <Stack
          direction='row'
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          <Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
            <LibraryMusicIcon color='primary' />
            <Typography variant='h5' component='h1'>
              기상음악
            </Typography>
          </Stack>
          <DormitoryToggle value={dormitory} onChange={onDormitoryChange} />
        </Stack>
        <Typography variant='caption' sx={{ display: 'block', mt: 1, color: 'text.secondary' }}>
          {subtitle}
        </Typography>
      </Box>

      {body}

      <Divider />
      <Box sx={{ px: 2.5, py: 1.5 }}>
        {signedIn ? (
          <Stack
            direction='row'
            spacing={1}
            sx={{ alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Typography variant='caption' sx={{ color: 'text.secondary' }}>
              {loading || error
                ? ''
                : truncated
                  ? `상위 ${HOME_QUEUE_PREVIEW_LIMIT}곡까지 표시돼요.`
                  : `총 ${previewItems.length}곡 대기 중`}
            </Typography>
            <Button
              size='small'
              endIcon={<ArrowForwardIcon />}
              onClick={onOpenReveille}
              sx={{ flexShrink: 0 }}
            >
              전체 대기열 · 신청
            </Button>
          </Stack>
        ) : (
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
          >
            <Typography variant='caption' sx={{ color: 'text.secondary' }}>
              로그인하면 전체 대기열 확인과 기상음악 신청이 가능해요.
            </Typography>
            <Button
              variant='outlined'
              size='small'
              endIcon={<ArrowForwardIcon />}
              onClick={onSignIn}
              sx={{ flexShrink: 0, alignSelf: { xs: 'flex-start', sm: 'center' } }}
            >
              로그인하고 더 보기
            </Button>
          </Stack>
        )}
      </Box>
    </Paper>
  )
}

export default ReveillePreviewCard
