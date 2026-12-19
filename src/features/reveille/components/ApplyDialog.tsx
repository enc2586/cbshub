import * as React from 'react'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import { SearchedMusic } from '../types/reveille'
import { ScheduledMusic, dayShortLabel } from '../utils/schedule'
import MusicArtwork from './MusicArtwork'

type Props = {
  music: SearchedMusic | null
  dormitoryName: string
  remaining: number
  maxApplies: number
  /** Estimated day the song would be played if applied now */
  estimatedDay: number
  duplicate?: ScheduledMusic
  onConfirm: (music: SearchedMusic) => Promise<void>
  onClose: () => void
}

function ApplyDialog({
  music,
  dormitoryName,
  remaining,
  maxApplies,
  estimatedDay,
  duplicate,
  onConfirm,
  onClose,
}: Props) {
  const theme = useTheme()
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'))
  const [submitting, setSubmitting] = React.useState(false)
  const lastMusic = React.useRef<SearchedMusic | null>(null)
  if (music) lastMusic.current = music
  const shown = music ?? lastMusic.current

  const handleConfirm = async () => {
    if (!shown) return
    setSubmitting(true)
    try {
      await onConfirm(shown)
    } finally {
      setSubmitting(false)
    }
  }

  const blocked = remaining <= 0

  return (
    <Dialog
      open={Boolean(music)}
      onClose={submitting ? undefined : onClose}
      fullWidth
      maxWidth='xs'
      // Bottom-sheet feel on phones: anchored at the bottom, thumb-reachable buttons.
      sx={isPhone ? { '& .MuiDialog-container': { alignItems: 'flex-end' } } : undefined}
      slotProps={{
        paper: {
          sx: isPhone
            ? { m: 0, width: '100%', maxWidth: '100%', borderRadius: '16px 16px 0 0' }
            : { borderRadius: 3 },
        },
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>{dormitoryName} 기상음악으로 신청할까요?</DialogTitle>
      <DialogContent>
        {shown && (
          <Stack spacing={2}>
            <Stack direction='row' spacing={2} sx={{ alignItems: 'center' }}>
              <MusicArtwork src={shown.artworkUrl} size={64} />
              <Stack sx={{ minWidth: 0 }}>
                <Typography variant='subtitle1' sx={{ fontWeight: 700 }} noWrap>
                  {shown.name}
                </Typography>
                <Typography variant='body2' sx={{ color: 'text.secondary' }} noWrap>
                  {shown.artist}
                </Typography>
                {shown.album && (
                  <Typography variant='caption' sx={{ color: 'text.disabled' }} noWrap>
                    {shown.album}
                  </Typography>
                )}
              </Stack>
            </Stack>

            {duplicate && (
              <Alert severity='warning'>
                같은 곡이 이미 대기열에 있어요 ({dayShortLabel(duplicate.day)} 재생 예정).
              </Alert>
            )}

            {blocked ? (
              <Alert severity='error'>
                신청 상한({maxApplies}곡)에 도달했어요. 신청한 곡이 재생되거나 삭제하면 다시 신청할
                수 있어요.
              </Alert>
            ) : (
              <Typography variant='body2' sx={{ color: 'text.secondary' }}>
                지금 신청하면 <b>{dayShortLabel(estimatedDay)}</b> 재생될 예정이에요. 신청 후{' '}
                {remaining - 1}곡 더 신청할 수 있어요.
              </Typography>
            )}
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: isPhone ? 3 : 2, gap: 1 }}>
        <Button onClick={onClose} disabled={submitting} fullWidth={isPhone} size='large'>
          취소
        </Button>
        <Button
          variant='contained'
          onClick={handleConfirm}
          disabled={blocked}
          loading={submitting}
          fullWidth={isPhone}
          size='large'
          autoFocus
        >
          신청하기
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ApplyDialog
