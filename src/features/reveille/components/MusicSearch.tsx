import * as React from 'react'
import {
  Alert,
  Box,
  Button,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import {
  Clear as ClearIcon,
  EditNote as EditNoteIcon,
  Search as SearchIcon,
  SearchOff as SearchOffIcon,
} from '@mui/icons-material'

import { SearchedMusic } from '../types/reveille'
import { searchMusic as defaultSearchMusic } from '../services/musicSearch'
import { formatDuration } from '../utils/schedule'
import MusicArtwork from './MusicArtwork'

type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; query: string; results: SearchedMusic[] }
  | { status: 'error'; query: string; message: string }

export type MusicSearchHandle = { reset: () => void }

type Props = {
  onSelect: (music: SearchedMusic) => void
  onManualEntry: (initialTitle: string) => void
  /** Injected in tests / previews; defaults to the iTunes search. */
  search?: (query: string, signal?: AbortSignal) => Promise<SearchedMusic[]>
  /** Desktop sidebar: shrink to the available height and scroll the results inside. */
  fillHeight?: boolean
  /** Songs longer than this (seconds) are marked as not applicable. */
  maxSongSeconds?: number | null
}

const MusicSearch = React.forwardRef<MusicSearchHandle, Props>(function MusicSearch(
  { onSelect, onManualEntry, search = defaultSearchMusic, fillHeight, maxSongSeconds },
  ref,
) {
  const [query, setQuery] = React.useState('')
  const [state, setState] = React.useState<SearchState>({ status: 'idle' })
  const abortRef = React.useRef<AbortController | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useImperativeHandle(ref, () => ({
    reset: () => {
      abortRef.current?.abort()
      setQuery('')
      setState({ status: 'idle' })
    },
  }))

  React.useEffect(() => () => abortRef.current?.abort(), [])

  const runSearch = async (term = query) => {
    const trimmed = term.trim()
    if (trimmed === '') {
      inputRef.current?.focus()
      return
    }
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setState({ status: 'loading' })
    // Hide the on-screen keyboard on phones so the results are visible.
    inputRef.current?.blur()

    try {
      const results = await search(trimmed, controller.signal)
      if (!controller.signal.aborted) setState({ status: 'success', query: trimmed, results })
    } catch (error) {
      if (controller.signal.aborted) return
      const message =
        error instanceof Error && error.name === 'MusicSearchError'
          ? error.message
          : '검색 중 문제가 생겼어요. 잠시 후 다시 시도해주세요.'
      setState({ status: 'error', query: trimmed, message })
    }
  }

  return (
    <Stack spacing={1.5} sx={fillHeight ? { minHeight: 0, flex: '0 1 auto' } : undefined}>
      <Box
        component='form'
        role='search'
        onSubmit={(e) => {
          e.preventDefault()
          runSearch()
        }}
        sx={{ display: 'flex', gap: 1 }}
      >
        <TextField
          inputRef={inputRef}
          fullWidth
          variant='outlined'
          size='small'
          placeholder='곡 제목이나 가수 이름'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          slotProps={{
            htmlInput: { enterKeyHint: 'search', 'aria-label': '음악 검색어', maxLength: 100 },
            input: {
              startAdornment: (
                <InputAdornment position='start'>
                  <SearchIcon fontSize='small' />
                </InputAdornment>
              ),
              endAdornment: query ? (
                <InputAdornment position='end'>
                  <IconButton
                    size='small'
                    edge='end'
                    aria-label='검색어 지우기'
                    onClick={() => {
                      setQuery('')
                      inputRef.current?.focus()
                    }}
                  >
                    <ClearIcon fontSize='small' />
                  </IconButton>
                </InputAdornment>
              ) : undefined,
            },
          }}
        />
        <Button
          type='submit'
          variant='contained'
          disabled={state.status === 'loading'}
          sx={{ flexShrink: 0, px: 2.5 }}
        >
          검색
        </Button>
      </Box>

      <Box
        aria-live='polite'
        sx={
          fillHeight
            ? {
                minHeight: state.status === 'success' && state.results.length > 0 ? 160 : 0,
                flex: '0 1 auto',
                overflowY: 'auto',
                mx: -1,
              }
            : { mx: -1 }
        }
      >
        {state.status === 'idle' && (
          <Typography variant='body2' sx={{ color: 'text.secondary', px: 1, py: 0.5 }}>
            예) <b>아이유 밤편지</b>, <b>day6 welcome to the show</b>
          </Typography>
        )}

        {state.status === 'loading' && (
          <List dense disablePadding aria-label='검색 중'>
            {Array.from({ length: 5 }, (_, i) => (
              <ListItem key={i} sx={{ px: 1 }}>
                <ListItemAvatar>
                  <Skeleton variant='rounded' width={44} height={44} />
                </ListItemAvatar>
                <ListItemText
                  sx={{ ml: 1.5 }}
                  primary={<Skeleton width='60%' />}
                  secondary={<Skeleton width='40%' />}
                />
              </ListItem>
            ))}
          </List>
        )}

        {state.status === 'error' && (
          <Alert
            severity='error'
            sx={{ mx: 1 }}
            action={
              <Button color='inherit' size='small' onClick={() => runSearch(state.query)}>
                다시 시도
              </Button>
            }
          >
            {state.message}
          </Alert>
        )}

        {state.status === 'success' && state.results.length === 0 && (
          <Stack spacing={1} sx={{ alignItems: 'center', py: 3, color: 'text.secondary' }}>
            <SearchOffIcon sx={{ fontSize: 36, color: 'text.disabled' }} />
            <Typography variant='body2'>‘{state.query}’ 검색 결과가 없어요</Typography>
          </Stack>
        )}

        {state.status === 'success' && state.results.length > 0 && (
          <List dense disablePadding aria-label='검색 결과'>
            {state.results.map((music) => {
              const seconds = music.durationMs ? Math.round(music.durationMs / 1000) : null
              const tooLong = Boolean(maxSongSeconds && seconds && seconds > maxSongSeconds)
              return (
                <ListItemButton
                  key={music.id}
                  onClick={() => onSelect(music)}
                  sx={{ borderRadius: 1.5, px: 1, gap: 1.5 }}
                >
                  <MusicArtwork src={music.artworkUrl} />
                  <ListItemText
                    primary={music.name}
                    secondary={music.album ? `${music.artist} · ${music.album}` : music.artist}
                    slotProps={{
                      primary: { noWrap: true, sx: { fontWeight: 600 } },
                      secondary: { noWrap: true },
                    }}
                    sx={tooLong ? { opacity: 0.6 } : undefined}
                  />
                  {seconds && (
                    <Typography
                      variant='caption'
                      sx={{
                        flexShrink: 0,
                        fontVariantNumeric: 'tabular-nums',
                        color: tooLong ? 'error.main' : 'text.secondary',
                        fontWeight: tooLong ? 700 : 400,
                      }}
                    >
                      {formatDuration(seconds)}
                    </Typography>
                  )}
                </ListItemButton>
              )
            })}
          </List>
        )}
      </Box>

      {(state.status === 'success' || state.status === 'error') && (
        <Button
          variant='text'
          size='small'
          startIcon={<EditNoteIcon />}
          onClick={() => onManualEntry(state.query)}
          sx={{ alignSelf: 'flex-start' }}
        >
          찾는 곡이 없나요? 직접 입력하기
        </Button>
      )}
    </Stack>
  )
})

export default MusicSearch
