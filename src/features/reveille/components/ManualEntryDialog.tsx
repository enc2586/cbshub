import * as React from 'react'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material'
import { SearchedMusic } from '../types/reveille'
import { parseDuration } from '../utils/schedule'

type Props = {
  open: boolean
  initialTitle?: string
  onSubmit: (music: SearchedMusic) => void
  onClose: () => void
}

function ManualEntryDialog({ open, initialTitle = '', onSubmit, onClose }: Props) {
  const [title, setTitle] = React.useState('')
  const [artist, setArtist] = React.useState('')
  const [length, setLength] = React.useState('')
  const [touched, setTouched] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      setTitle(initialTitle)
      setArtist('')
      setLength('')
      setTouched(false)
    }
  }, [open, initialTitle])

  const trimmedTitle = title.trim()
  const trimmedArtist = artist.trim()
  const seconds = parseDuration(length)
  const lengthValid = seconds !== null && seconds > 0
  const valid = trimmedTitle !== '' && trimmedArtist !== '' && lengthValid

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!valid) return
    onSubmit({
      id: `manual-${trimmedTitle}-${trimmedArtist}`,
      name: trimmedTitle,
      artist: trimmedArtist,
      durationMs: seconds! * 1000,
      manual: true,
    })
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='xs'>
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>직접 입력하기</DialogTitle>
        <DialogContent>
          <DialogContentText variant='body2' sx={{ mb: 2 }}>
            제목과 가수를 정확히 적어주세요.
          </DialogContentText>
          <Stack spacing={2}>
            <TextField
              label='곡 제목'
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              error={touched && trimmedTitle === ''}
              helperText={touched && trimmedTitle === '' ? '제목을 입력해주세요' : ' '}
              autoFocus
              fullWidth
              variant='outlined'
              slotProps={{ htmlInput: { maxLength: 100 } }}
            />
            <TextField
              label='가수'
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              error={touched && trimmedArtist === ''}
              helperText={touched && trimmedArtist === '' ? '가수를 입력해주세요' : ' '}
              fullWidth
              variant='outlined'
              slotProps={{ htmlInput: { maxLength: 100 } }}
            />
            <TextField
              label='길이'
              placeholder='3:45'
              value={length}
              onChange={(e) => setLength(e.target.value)}
              error={touched && !lengthValid}
              helperText={touched && !lengthValid ? '분:초 형식으로 입력해주세요 (예: 3:45)' : ' '}
              fullWidth
              variant='outlined'
              // `numeric` keypads on phones have no ':' key, so keep the text keyboard.
              slotProps={{ htmlInput: { maxLength: 8, inputMode: 'text' } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>취소</Button>
          <Button type='submit' variant='contained'>
            다음
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default ManualEntryDialog
