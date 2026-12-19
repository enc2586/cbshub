import { Avatar, SxProps, Theme } from '@mui/material'
import { MusicNote as MusicNoteIcon } from '@mui/icons-material'

function MusicArtwork({
  src,
  size = 44,
  sx,
}: {
  src?: string
  size?: number
  sx?: SxProps<Theme>
}) {
  return (
    <Avatar
      variant='rounded'
      src={src}
      alt=''
      sx={[
        { width: size, height: size, bgcolor: 'action.selected', color: 'text.secondary' },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      slotProps={{ img: { loading: 'lazy' } }}
    >
      <MusicNoteIcon fontSize='small' />
    </Avatar>
  )
}

export default MusicArtwork
