import { List, ListItem, ListItemText, Typography } from '@mui/material'
import { DoneAll as DoneAllIcon, Block as BlockIcon } from '@mui/icons-material'
import { CensoredMusic, PlayedMusic } from '../types/reveille'
import { EmptyState, ListSkeleton } from './QueueList'

const dateFormatter = new Intl.DateTimeFormat('ko-KR', {
  month: 'numeric',
  day: 'numeric',
  weekday: 'short',
  timeZone: 'Asia/Seoul',
})

type Props =
  | { kind: 'played'; items: PlayedMusic[]; loading?: boolean }
  | { kind: 'censored'; items: CensoredMusic[]; loading?: boolean }

function HistoryList(props: Props) {
  if (props.loading) return <ListSkeleton />

  if (props.items.length === 0) {
    return props.kind === 'played' ? (
      <EmptyState icon={<DoneAllIcon />} title='아직 재생된 곡이 없어요' />
    ) : (
      <EmptyState
        icon={<BlockIcon />}
        title='최근 2주간 검열된 곡이 없어요'
        description='학교에서 틀기 어려운 곡은 관리자가 검열할 수 있어요.'
      />
    )
  }

  return (
    <List disablePadding>
      {props.kind === 'played'
        ? props.items.map((music) => (
            <ListItem key={music.id} divider>
              <ListItemText
                primary={music.title}
                secondary={music.artist}
                slotProps={{
                  primary: { noWrap: true, sx: { fontWeight: 600 } },
                  secondary: { noWrap: true },
                }}
              />
              <Typography variant='caption' sx={{ color: 'text.secondary', ml: 2, flexShrink: 0 }}>
                {dateFormatter.format(music.playedOn)}
              </Typography>
            </ListItem>
          ))
        : props.items.map((music) => (
            <ListItem key={music.id} divider sx={{ alignItems: 'flex-start' }}>
              <ListItemText
                primary={`${music.title} · ${music.artist}`}
                secondary={`사유: ${music.reason}`}
                slotProps={{ primary: { sx: { fontWeight: 600 } } }}
              />
              <Typography
                variant='caption'
                sx={{ color: 'text.secondary', ml: 2, mt: 0.75, flexShrink: 0 }}
              >
                {dateFormatter.format(music.censoredOn)}
              </Typography>
            </ListItem>
          ))}
    </List>
  )
}

export default HistoryList
