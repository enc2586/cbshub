import * as React from 'react'
import {
  alpha,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListSubheader,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material'
import { DeleteOutlined as DeleteIcon, QueueMusic as QueueMusicIcon } from '@mui/icons-material'
import {
  ScheduledMusic,
  dayLabel,
  formatDuration,
  groupByDay,
  groupSummary,
} from '../utils/schedule'

type Props = {
  scheduled: ScheduledMusic[]
  currentUid?: string
  loading?: boolean
  onRemove: (music: ScheduledMusic) => Promise<void>
}

function QueueList({ scheduled, currentUid, loading, onRemove }: Props) {
  const [target, setTarget] = React.useState<ScheduledMusic | null>(null)
  const [removing, setRemoving] = React.useState(false)

  if (loading) return <ListSkeleton />

  if (scheduled.length === 0) {
    return (
      <EmptyState
        icon={<QueueMusicIcon />}
        title='대기열이 비어 있어요'
        description='첫 번째 기상음악을 신청해보세요!'
      />
    )
  }

  const handleRemove = async () => {
    if (!target) return
    setRemoving(true)
    try {
      await onRemove(target)
      setTarget(null)
    } finally {
      setRemoving(false)
    }
  }

  return (
    <>
      <List disablePadding sx={{ pb: 1 }}>
        {groupByDay(scheduled).map(({ day, items }) => (
          <li key={day}>
            <Box component='ul' sx={{ p: 0 }}>
              <ListSubheader
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  lineHeight: '36px',
                  fontWeight: 700,
                  bgcolor: 'background.paper',
                  backgroundImage: 'inherit',
                  top: 48,
                  zIndex: 1,
                  borderBottom: 1,
                  borderColor: 'divider',
                }}
              >
                <span>{dayLabel(day)}</span>
                <Typography component='span' variant='caption' sx={{ color: 'text.secondary' }}>
                  {groupSummary(items)}
                </Typography>
              </ListSubheader>
              {items.map((music) => {
                const mine = Boolean(currentUid) && music.user === currentUid
                return (
                  <ListItem
                    key={music.id}
                    sx={(theme) => ({
                      pr: mine ? 7 : 2,
                      ...(mine && {
                        bgcolor: alpha(theme.palette.primary.main, 0.12),
                        borderLeft: `3px solid ${theme.palette.primary.main}`,
                      }),
                    })}
                    secondaryAction={
                      mine ? (
                        <Tooltip title='신청 취소'>
                          <IconButton
                            edge='end'
                            aria-label={`${music.title} 신청 취소`}
                            onClick={() => setTarget(music)}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Tooltip>
                      ) : undefined
                    }
                  >
                    <Typography
                      variant='body2'
                      sx={{ width: 28, flexShrink: 0, color: 'text.disabled', fontWeight: 600 }}
                    >
                      {music.position + 1}
                    </Typography>
                    <ListItemText
                      primary={
                        <Stack
                          direction='row'
                          spacing={1}
                          sx={{ alignItems: 'center', minWidth: 0 }}
                        >
                          <Typography noWrap sx={{ fontWeight: 600, minWidth: 0 }}>
                            {music.title}
                          </Typography>
                          {mine && <Chip label='내 신청' size='small' color='primary' />}
                        </Stack>
                      }
                      secondary={
                        music.duration
                          ? `${music.artist} · ${formatDuration(music.duration)}`
                          : music.artist
                      }
                      slotProps={{ secondary: { noWrap: true } }}
                    />
                  </ListItem>
                )
              })}
            </Box>
          </li>
        ))}
      </List>

      <Dialog open={Boolean(target)} onClose={() => !removing && setTarget(null)}>
        <DialogTitle>신청을 취소할까요?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            <b>{target?.title}</b> · {target?.artist}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTarget(null)} disabled={removing}>
            유지
          </Button>
          <Button color='error' variant='contained' onClick={handleRemove} loading={removing}>
            신청 취소
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <List aria-label='불러오는 중'>
      {Array.from({ length: rows }, (_, i) => (
        <ListItem key={i}>
          <ListItemText primary={<Skeleton width='55%' />} secondary={<Skeleton width='30%' />} />
        </ListItem>
      ))}
    </List>
  )
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode
  title: string
  description?: string
}) {
  return (
    <Stack
      spacing={1}
      sx={{
        alignItems: 'center',
        justifyContent: 'center',
        py: 6,
        px: 2,
        textAlign: 'center',
        color: 'text.secondary',
        '& svg': { fontSize: 40, color: 'text.disabled' },
      }}
    >
      {icon}
      <Typography sx={{ fontWeight: 600 }}>{title}</Typography>
      {description && <Typography variant='body2'>{description}</Typography>}
    </Stack>
  )
}

export default QueueList
