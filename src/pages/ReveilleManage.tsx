import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  alpha,
  Backdrop,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  FormControlLabel,
  InputAdornment,
  Paper,
  Slider,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import {
  AcUnit as AcUnitIcon,
  ArrowBack as ArrowBackIcon,
  ContentCopy as ContentCopyIcon,
  FlashOn as FlashOnIcon,
  ManageAccountsOutlined as ManagersIcon,
  QueueMusic as QueueMusicIcon,
  Settings as SettingsIcon,
  TaskAlt as TaskAltIcon,
} from '@mui/icons-material'
import toast from 'react-hot-toast'
import {
  deleteField,
  doc,
  FieldValue,
  serverTimestamp,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'

import { useAuth, useUserData } from 'features/authentication'
import { DormitoryToggle, useReveilleConfig, useReveilleQueue } from 'features/reveille'
import { getDefaultDormitory } from 'features/reveille/utils/dormitory'
import {
  dayLabel,
  describeLimit,
  formatDuration,
  getDailyLimits,
  getMaxSongSeconds,
  DEFAULT_MAX_SONG_SECONDS,
  groupByDay,
  groupSummary,
  parseDuration,
  scheduleQueue,
  ScheduledMusic,
} from 'features/reveille/utils/schedule'
import ManagersDialog from 'features/reveille/components/ManagersDialog'
import useUserNames from 'features/reveille/hooks/useUserNames'
import { EmptyState, ListSkeleton } from 'features/reveille/components/QueueList'
import { DailyLimit, QueuedMusic, ReveilleConfig } from 'features/reveille/types/reveille'
import { db } from 'services/firestore'
import { Dormitory } from 'types/dormitories'

const appliedFormatter = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hour12: false,
  timeZone: 'Asia/Seoul',
})

const defaultConfig: ReveilleConfig = {
  bannedUsers: {},
  maxReveilleApplies: { default: 5 },
  playsPerDay: { sareum: 5, chungwoon: 5 },
}

const musicLabel = (music: QueuedMusic) => `${music.title} · ${music.artist}`
const musicLine = (music: QueuedMusic) =>
  music.duration ? `${musicLabel(music)} (${formatDuration(music.duration)})` : musicLabel(music)

/** Firestore allows at most 500 writes per batch; each moved item takes two (set + delete). */
const MAX_BATCH_WRITES = 500
const ITEMS_PER_BATCH = Math.floor((MAX_BATCH_WRITES - 1) / 2)

/**
 * Moves the given queue items to `played` (or `censored`), split into batches under Firestore's
 * 500-write limit. Each item's set + delete stay in the same batch, so no song is ever duplicated
 * or lost; the ban update rides on the last batch so it applies only once every song has moved.
 * (The old per-user `reveillesApplied` decrement is gone: nothing read it, it was never
 * incremented, and it made the whole batch fail when an applicant's account was deleted.)
 */
async function moveQueueItems(
  dormitory: Dormitory,
  items: QueuedMusic[],
  target: 'played' | 'censored',
  extra: Record<string, unknown>,
  banUntil?: Date,
) {
  const chunks: QueuedMusic[][] = []
  for (let i = 0; i < items.length; i += ITEMS_PER_BATCH) {
    chunks.push(items.slice(i, i + ITEMS_PER_BATCH))
  }
  if (chunks.length === 0) chunks.push([])

  for (const [index, chunk] of chunks.entries()) {
    const batch = writeBatch(db)
    for (const item of chunk) {
      batch.set(doc(db, 'reveille', dormitory, target, item.id), {
        ...toStoredMusic(item),
        ...extra,
      })
      batch.delete(doc(db, 'reveille', dormitory, 'queue', item.id))
    }
    if (banUntil && index === chunks.length - 1) {
      const updateData: { [k: string]: FieldValue | Timestamp } = {}
      for (const user of new Set(items.map((item) => item.user))) {
        updateData['bannedUsers.' + user] = Timestamp.fromDate(banUntil)
      }
      batch.update(doc(db, 'reveille', 'configuration'), updateData)
    }
    await batch.commit()
  }
}

/**
 * Drops the document id and the client-only `ScheduledMusic` fields (`position`, `day`) the queue
 * list adds, so only real song data is saved to `played` / `censored`.
 */
const toStoredMusic = (item: QueuedMusic | ScheduledMusic): Omit<QueuedMusic, 'id'> => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, position, day, ...data } = item as ScheduledMusic
  return data
}

function ReveilleManagement() {
  const navigate = useNavigate()
  const theme = useTheme()
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'))
  const user = useAuth()
  const userData = useUserData()
  const liveConfig = useReveilleConfig()
  const config = liveConfig ?? defaultConfig
  const queueState = useReveilleQueue()

  const [dormitory, setDormitory] = React.useState<Dormitory>('sareum')
  const dormitoryTouched = React.useRef(false)
  React.useEffect(() => {
    if (userData && !dormitoryTouched.current) setDormitory(getDefaultDormitory(userData))
  }, [userData])

  const queue = queueState.data[dormitory]
  const limit = getDailyLimits(liveConfig)[dormitory]
  const maxSongSeconds = getMaxSongSeconds(liveConfig)
  const scheduled = React.useMemo(() => scheduleQueue(queue, limit), [queue, limit])
  const nextBatch = scheduled.filter((music) => music.day === 0)
  const isAdmin = Boolean(userData?.authority.includes('administrator'))
  const userNames = useUserNames(
    queue.map((music) => music.user),
    isAdmin,
  )

  // Selection is tracked by document id, so live updates never shift what is selected.
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())
  React.useEffect(() => setSelectedIds(new Set()), [dormitory])
  const selected = scheduled.filter((music) => selectedIds.has(music.id))

  const toggle = (ids: string[], on?: boolean) =>
    setSelectedIds((prev) => {
      const next = new Set(prev)
      const turnOn = on ?? ids.some((id) => !next.has(id))
      ids.forEach((id) => (turnOn ? next.add(id) : next.delete(id)))
      return next
    })

  const [dialog, setDialog] = React.useState<null | 'played' | 'censor' | 'settings' | 'managers'>(
    null,
  )
  const [dialogItems, setDialogItems] = React.useState<QueuedMusic[]>([])
  const [busy, setBusy] = React.useState(false)

  const copyTitles = async (items: QueuedMusic[]) => {
    try {
      await navigator.clipboard.writeText(items.map(musicLabel).join('\n'))
      toast.success(`${items.length}곡을 복사했어요`)
    } catch {
      toast.error('클립보드에 복사하지 못했어요')
    }
  }

  const requireSelection = () => {
    if (selected.length === 0) {
      toast.error('한 개 이상의 곡을 선택해주세요')
      return false
    }
    return true
  }

  const openDialog = (kind: 'played' | 'censor', items: QueuedMusic[]) => {
    setDialogItems(items)
    setDialog(kind)
  }

  const processPlayed = async (copyFirst: boolean) => {
    const items = dialogItems
    if (copyFirst) await copyTitles(items)
    setDialog(null)
    setBusy(true)
    const toastId = toast.loading('재생처리 중')
    try {
      await moveQueueItems(dormitory, items, 'played', { playedOn: serverTimestamp() })
      toast.success(`${items.length}곡 재생처리에 성공했어요`, { id: toastId })
      toggle(
        items.map((i) => i.id),
        false,
      )
    } catch {
      toast.error('재생처리에 실패했어요', { id: toastId })
    } finally {
      setBusy(false)
    }
  }

  const processCensor = async (reason: string, banDays: number) => {
    const items = dialogItems
    setDialog(null)
    setBusy(true)
    const toastId = toast.loading(`${items.length}곡 검열 처리 중`)
    let banUntil: Date | undefined
    if (banDays > 0) {
      banUntil = new Date()
      banUntil.setDate(banUntil.getDate() + banDays)
    }
    try {
      await moveQueueItems(
        dormitory,
        items,
        'censored',
        { censoredOn: serverTimestamp(), reason },
        banUntil,
      )
      toast.success('검열처리 성공!', { id: toastId })
      toggle(
        items.map((i) => i.id),
        false,
      )
    } catch {
      toast.error('검열처리에 실패했어요', { id: toastId })
    } finally {
      setBusy(false)
    }
  }

  const saveConfig = async (next: SettingsValues) => {
    setDialog(null)
    setBusy(true)
    // Older cached clients only read playsPerDay; keep it roughly in sync.
    const legacyCount = (l: DailyLimit) => l.songs ?? Math.max(1, Math.round((l.minutes ?? 20) / 4))
    try {
      // Only touch the settings fields, so bans written meanwhile are never overwritten.
      await updateDoc(doc(db, 'reveille', 'configuration'), {
        'maxReveilleApplies.default': next.maxApplies,
        dailyLimit: next.dailyLimit,
        playsPerDay: {
          sareum: legacyCount(next.dailyLimit.sareum),
          chungwoon: legacyCount(next.dailyLimit.chungwoon),
        },
        maxSongSeconds: next.maxSongSeconds,
        // Prune expired bans (students no longer remove their own entry).
        ...Object.fromEntries(
          Object.entries(config.bannedUsers ?? {})
            .filter(([, until]) => until.toDate() <= new Date())
            .map(([uid]) => [`bannedUsers.${uid}`, deleteField()]),
        ),
      })
      toast.success('설정을 업데이트했어요')
    } catch {
      toast.error('설정을 저장하지 못했어요')
    } finally {
      setBusy(false)
    }
  }

  const allSelected = scheduled.length > 0 && selected.length === scheduled.length

  return (
    <Stack spacing={2} sx={{ pb: isPhone && selected.length > 0 ? 10 : 0 }}>
      {/* Header */}
      <Paper sx={{ p: 2, borderRadius: 3 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
        >
          <Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
            <IconButton aria-label='기상음악으로 돌아가기' onClick={() => navigate('/reveille')}>
              <ArrowBackIcon />
            </IconButton>
            <Typography variant='h5' component='h1'>
              기상음악 관리
            </Typography>
          </Stack>
          <Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
            <DormitoryToggle
              value={dormitory}
              onChange={(next) => {
                dormitoryTouched.current = true
                setDormitory(next)
              }}
            />
            <Tooltip title='관리자'>
              <IconButton aria-label='관리자' onClick={() => setDialog('managers')}>
                <ManagersIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title='설정'>
              <IconButton aria-label='설정' onClick={() => setDialog('settings')}>
                <SettingsIcon />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
        <Stack direction='row' spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', rowGap: 1 }}>
          <Chip size='small' label={`대기 ${queue.length}곡`} />
          <Chip size='small' label={`하루 ${describeLimit(limit)}`} />
          {maxSongSeconds && (
            <Chip size='small' label={`곡 길이 ${formatDuration(maxSongSeconds)} 이하`} />
          )}
          <Chip size='small' label={`1인 신청 상한 ${config.maxReveilleApplies.default}곡`} />
        </Stack>
      </Paper>

      {/* Today's batch: the one action managers do every morning */}
      <Paper sx={{ p: 2, borderRadius: 3 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant='h6' component='h2'>
              {dayLabel(0)}
            </Typography>
            {nextBatch.length > 0 && (
              <Typography variant='body2' sx={{ color: 'text.secondary' }}>
                {groupSummary(nextBatch)}
              </Typography>
            )}
            {nextBatch.length > 0 ? (
              <Box component='ol' sx={{ m: 0, mt: 0.5, pl: 2.5, color: 'text.secondary' }}>
                {nextBatch.map((music) => (
                  <Typography component='li' variant='body2' key={music.id} noWrap>
                    {musicLine(music)}
                  </Typography>
                ))}
              </Box>
            ) : (
              <Typography variant='body2' sx={{ color: 'text.secondary' }}>
                대기열이 비어 있어요.
              </Typography>
            )}
          </Box>
          <Button
            variant='contained'
            size='large'
            startIcon={<FlashOnIcon />}
            disabled={nextBatch.length === 0 || busy}
            onClick={() => openDialog('played', nextBatch)}
            sx={{ flexShrink: 0 }}
          >
            제목 복사 후 재생처리
          </Button>
        </Stack>
      </Paper>

      {/* Full queue */}
      <Paper sx={{ borderRadius: 3 }}>
        <Stack
          direction='row'
          spacing={1}
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 2,
            alignItems: 'center',
            px: 1,
            py: 0.5,
            minHeight: 52,
            // Opaque background (solid paper + tint) so rows never show through the sticky bar.
            bgcolor: 'background.paper',
            backgroundImage: selected.length
              ? `linear-gradient(${alpha(theme.palette.primary.main, 0.24)}, ${alpha(theme.palette.primary.main, 0.24)})`
              : 'inherit',
            borderBottom: 1,
            borderColor: 'divider',
            borderRadius: '12px 12px 0 0',
          }}
        >
          <Checkbox
            checked={allSelected}
            indeterminate={selected.length > 0 && !allSelected}
            disabled={scheduled.length === 0}
            onChange={() =>
              toggle(
                scheduled.map((m) => m.id),
                !allSelected,
              )
            }
            slotProps={{ input: { 'aria-label': '전체 선택' } }}
          />
          <Typography sx={{ flexGrow: 1, fontWeight: 600 }}>
            {selected.length > 0 ? `${selected.length}곡 선택됨` : '전체 대기열'}
          </Typography>
          {!isPhone && (
            <SelectionActions
              disabled={busy}
              onCopy={() => requireSelection() && copyTitles(selected)}
              onPlayed={() => requireSelection() && openDialog('played', selected)}
              onCensor={() => requireSelection() && openDialog('censor', selected)}
            />
          )}
        </Stack>

        {queueState.loading ? (
          <ListSkeleton />
        ) : scheduled.length === 0 ? (
          <EmptyState icon={<QueueMusicIcon />} title='저런.. 한 곡도 없네요' />
        ) : (
          <List disablePadding>
            {groupByDay(scheduled).map(({ day, items }) => {
              const ids = items.map((m) => m.id)
              const groupSelected = ids.filter((id) => selectedIds.has(id)).length
              return (
                <li key={day}>
                  <Box component='ul' sx={{ p: 0 }}>
                    <ListSubheader
                      sx={{
                        top: 52,
                        zIndex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                        pl: 1,
                        bgcolor: 'background.paper',
                        backgroundImage: 'inherit',
                        borderBottom: 1,
                        borderColor: 'divider',
                        fontWeight: 700,
                      }}
                    >
                      <Checkbox
                        size='small'
                        checked={groupSelected === ids.length}
                        indeterminate={groupSelected > 0 && groupSelected < ids.length}
                        onChange={() => toggle(ids)}
                        slotProps={{ input: { 'aria-label': `${dayLabel(day)} 전체 선택` } }}
                      />
                      {dayLabel(day)}
                      <Typography
                        component='span'
                        variant='caption'
                        sx={{ color: 'text.secondary' }}
                      >
                        {groupSummary(items)}
                      </Typography>
                    </ListSubheader>
                    {items.map((music) => (
                      <ListItem key={music.id} disablePadding>
                        <ListItemButton
                          onClick={() => toggle([music.id])}
                          selected={selectedIds.has(music.id)}
                          sx={{ pl: 1 }}
                        >
                          <ListItemIcon sx={{ minWidth: 42 }}>
                            <Checkbox
                              edge='start'
                              checked={selectedIds.has(music.id)}
                              tabIndex={-1}
                              disableRipple
                            />
                          </ListItemIcon>
                          <ListItemText
                            primary={musicLabel(music)}
                            secondary={[
                              music.duration ? formatDuration(music.duration) : null,
                              isAdmin ? (userNames[music.user] ?? music.userName) : null,
                              appliedFormatter.format(music.appliedOn),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                            slotProps={{ primary: { sx: { fontWeight: 600 } } }}
                          />
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </Box>
                </li>
              )
            })}
          </List>
        )}
      </Paper>

      {/* Phone: thumb-reachable action bar */}
      {isPhone && selected.length > 0 && (
        <Paper
          elevation={8}
          sx={{
            position: 'fixed',
            left: 8,
            right: 8,
            bottom: 'calc(8px + env(safe-area-inset-bottom))',
            zIndex: (t) => t.zIndex.appBar,
            p: 1,
            borderRadius: 3,
          }}
        >
          <SelectionActions
            fullWidth
            disabled={busy}
            onCopy={() => copyTitles(selected)}
            onPlayed={() => openDialog('played', selected)}
            onCensor={() => openDialog('censor', selected)}
          />
        </Paper>
      )}

      <PlayedDialog
        open={dialog === 'played'}
        items={dialogItems}
        onClose={() => setDialog(null)}
        onConfirm={processPlayed}
      />
      <CensorDialog
        open={dialog === 'censor'}
        items={dialogItems}
        onClose={() => setDialog(null)}
        onConfirm={processCensor}
      />
      <SettingsDialog
        open={dialog === 'settings'}
        config={config}
        onClose={() => setDialog(null)}
        onSave={saveConfig}
      />
      {user && (
        <ManagersDialog
          open={dialog === 'managers'}
          currentUid={user.uid}
          onClose={() => setDialog(null)}
        />
      )}
      <Backdrop open={busy} sx={{ color: '#fff', zIndex: (t) => t.zIndex.drawer + 1 }}>
        <CircularProgress color='inherit' />
      </Backdrop>
    </Stack>
  )
}

function SelectionActions({
  onCopy,
  onPlayed,
  onCensor,
  disabled,
  fullWidth,
}: {
  onCopy: () => void
  onPlayed: () => void
  onCensor: () => void
  disabled?: boolean
  fullWidth?: boolean
}) {
  return (
    <Stack direction='row' spacing={1} sx={{ width: fullWidth ? '100%' : undefined }}>
      <Button
        size='small'
        variant='outlined'
        startIcon={<ContentCopyIcon />}
        onClick={onCopy}
        disabled={disabled}
        fullWidth={fullWidth}
      >
        복사
      </Button>
      <Button
        size='small'
        variant='contained'
        startIcon={<TaskAltIcon />}
        onClick={onPlayed}
        disabled={disabled}
        fullWidth={fullWidth}
      >
        재생처리
      </Button>
      <Button
        size='small'
        variant='contained'
        color='error'
        startIcon={<AcUnitIcon />}
        onClick={onCensor}
        disabled={disabled}
        fullWidth={fullWidth}
      >
        검열
      </Button>
    </Stack>
  )
}

function MusicListPreview({ items }: { items: QueuedMusic[] }) {
  return (
    <Paper variant='outlined' sx={{ p: 1.5, maxHeight: 240, overflowY: 'auto' }}>
      {items.map((item) => (
        <Typography key={item.id} variant='body2'>
          {musicLine(item)}
        </Typography>
      ))}
    </Paper>
  )
}

function PlayedDialog({
  open,
  items,
  onClose,
  onConfirm,
}: {
  open: boolean
  items: QueuedMusic[]
  onClose: () => void
  onConfirm: (copyFirst: boolean) => void
}) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='sm'>
      <DialogTitle>{items.length}곡을 재생처리할까요?</DialogTitle>
      <DialogContent>
        <DialogContentText variant='body2' sx={{ mb: 1.5 }}>
          재생처리한 곡은 대기열에서 빠지고 되돌릴 수 없어요.
        </DialogContentText>
        <MusicListPreview items={items} />
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button onClick={onClose}>취소</Button>
        <Button onClick={() => onConfirm(false)}>재생처리만</Button>
        <Button variant='contained' startIcon={<ContentCopyIcon />} onClick={() => onConfirm(true)}>
          제목 복사 및 재생처리
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const banMarks = [
  { value: 0, label: '없음' },
  { value: 3, label: '3일' },
  { value: 7, label: '1주' },
  { value: 14, label: '2주' },
]

function CensorDialog({
  open,
  items,
  onClose,
  onConfirm,
}: {
  open: boolean
  items: QueuedMusic[]
  onClose: () => void
  onConfirm: (reason: string, banDays: number) => void
}) {
  const [reason, setReason] = React.useState('')
  const [banDays, setBanDays] = React.useState(3)
  const [acknowledged, setAcknowledged] = React.useState(false)
  React.useEffect(() => {
    if (open) {
      setReason('')
      setBanDays(3)
      setAcknowledged(false)
    }
  }, [open])

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='sm'>
      <DialogTitle>{items.length}곡 검열</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5}>
          <MusicListPreview items={items} />
          <TextField
            autoFocus
            label='검열 사유 (학생들에게 공개돼요)'
            fullWidth
            multiline
            minRows={2}
            variant='outlined'
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Box sx={{ px: 1 }}>
            <Typography variant='body2' sx={{ mb: 1 }}>
              신청자 신청 제한: <b>{banDays === 0 ? '없음' : `${banDays}일`}</b>
            </Typography>
            <Slider
              value={banDays}
              onChange={(_, value) => setBanDays(value as number)}
              step={1}
              valueLabelDisplay='auto'
              marks={banMarks}
              min={0}
              max={14}
            />
          </Box>
          <Stack
            direction='row'
            component='label'
            sx={{ alignItems: 'center', cursor: 'pointer', color: 'error.main' }}
          >
            <Checkbox
              color='error'
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
            />
            <Typography variant='body2'>검열과 신청 제한은 되돌릴 수 없음을 확인했어요.</Typography>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>취소</Button>
        <Button
          color='error'
          variant='contained'
          disabled={!acknowledged || reason.trim() === ''}
          onClick={() => onConfirm(reason.trim(), banDays)}
        >
          검열 적용
        </Button>
      </DialogActions>
    </Dialog>
  )
}

const applyMarks = [
  { value: 1, label: '1곡' },
  { value: 5, label: '5곡' },
  { value: 10, label: '10곡' },
]

type SettingsValues = {
  maxApplies: number
  dailyLimit: Record<Dormitory, DailyLimit>
  maxSongSeconds: number | null
}

type LimitDraft = { songsOn: boolean; songs: string; minutesOn: boolean; minutes: string }

const toDraft = (limit: DailyLimit): LimitDraft => ({
  songsOn: Boolean(limit.songs),
  songs: String(limit.songs ?? 5),
  minutesOn: Boolean(limit.minutes),
  minutes: String(limit.minutes ?? 20),
})

const positiveInt = (value: string) => {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 && n <= 999 ? n : null
}

const fromDraft = (draft: LimitDraft): DailyLimit | null => {
  const songs = draft.songsOn ? positiveInt(draft.songs) : null
  const minutes = draft.minutesOn ? positiveInt(draft.minutes) : null
  if (draft.songsOn && songs === null) return null
  if (draft.minutesOn && minutes === null) return null
  if (songs === null && minutes === null) return null
  return { songs, minutes }
}

const dormitoryLabels: Record<Dormitory, string> = { sareum: '사름학사', chungwoon: '청운학사' }

function SettingsDialog({
  open,
  config,
  onClose,
  onSave,
}: {
  open: boolean
  config: ReveilleConfig
  onClose: () => void
  onSave: (values: SettingsValues) => void
}) {
  const theme = useTheme()
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'))
  const [maxApplies, setMaxApplies] = React.useState(5)
  const [limits, setLimits] = React.useState<Record<Dormitory, LimitDraft>>({
    sareum: toDraft({ songs: 5, minutes: null }),
    chungwoon: toDraft({ songs: 5, minutes: null }),
  })
  const [maxOn, setMaxOn] = React.useState(false)
  const [maxText, setMaxText] = React.useState(formatDuration(DEFAULT_MAX_SONG_SECONDS))

  // Fill the form only when the dialog opens. Live config snapshots arriving while it is open
  // must not wipe what the manager is typing.
  const wasOpen = React.useRef(false)
  React.useEffect(() => {
    const justOpened = open && !wasOpen.current
    wasOpen.current = open
    if (!justOpened) return
    const current = getDailyLimits(config)
    const max = getMaxSongSeconds(config)
    setMaxApplies(config.maxReveilleApplies.default)
    setLimits({ sareum: toDraft(current.sareum), chungwoon: toDraft(current.chungwoon) })
    setMaxOn(Boolean(max))
    setMaxText(formatDuration(max ?? DEFAULT_MAX_SONG_SECONDS))
  }, [open, config])

  const parsed = {
    sareum: fromDraft(limits.sareum),
    chungwoon: fromDraft(limits.chungwoon),
  }
  const maxSeconds = maxOn ? parseDuration(maxText) : null
  const maxValid = !maxOn || (maxSeconds !== null && maxSeconds >= 60)
  const valid = parsed.sareum !== null && parsed.chungwoon !== null && maxValid

  const update = (dorm: Dormitory, patch: Partial<LimitDraft>) =>
    setLimits((prev) => ({ ...prev, [dorm]: { ...prev[dorm], ...patch } }))

  const limitRow = (dorm: Dormitory) => {
    const draft = limits[dorm]
    const invalid = parsed[dorm] === null
    return (
      <Box key={dorm}>
        <Typography sx={{ fontWeight: 700, mb: 0.5 }}>{dormitoryLabels[dorm]}</Typography>
        <Stack spacing={1}>
          <LimitField
            label='곡 수'
            unit='곡'
            checked={draft.songsOn}
            value={draft.songs}
            onToggle={(songsOn) => update(dorm, { songsOn })}
            onChange={(songs) => update(dorm, { songs })}
            error={draft.songsOn && positiveInt(draft.songs) === null}
          />
          <LimitField
            label='총 길이'
            unit='분'
            checked={draft.minutesOn}
            value={draft.minutes}
            onToggle={(minutesOn) => update(dorm, { minutesOn })}
            onChange={(minutes) => update(dorm, { minutes })}
            error={draft.minutesOn && positiveInt(draft.minutes) === null}
          />
          {invalid && !draft.songsOn && !draft.minutesOn && (
            <Typography variant='caption' sx={{ color: 'error.main' }}>
              기준을 하나 이상 골라주세요.
            </Typography>
          )}
        </Stack>
      </Box>
    )
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='xs' fullScreen={isPhone}>
      <DialogTitle>기상음악 설정</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={3}>
          <Box>
            <Typography variant='subtitle2' sx={{ mb: 1 }}>
              1인 신청 상한
            </Typography>
            <Box sx={{ px: 1 }}>
              <Slider
                value={maxApplies}
                onChange={(_, v) => setMaxApplies(Number(v))}
                step={1}
                marks={applyMarks}
                valueLabelDisplay='auto'
                min={1}
                max={10}
              />
            </Box>
          </Box>

          <Box>
            <Typography variant='subtitle2'>하루 재생량</Typography>
            <Typography
              variant='caption'
              sx={{ display: 'block', color: 'text.secondary', mb: 1.5 }}
            >
              둘 다 켜면 먼저 닿는 기준까지 재생해요. 길이를 모르는 곡은 4분으로 계산해요.
            </Typography>
            <Stack spacing={2}>{(['sareum', 'chungwoon'] as Dormitory[]).map(limitRow)}</Stack>
          </Box>

          <Box>
            <Typography variant='subtitle2' sx={{ mb: 1 }}>
              곡 길이 상한
            </Typography>
            <Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
              <Checkbox
                checked={maxOn}
                onChange={(e) => setMaxOn(e.target.checked)}
                slotProps={{ input: { 'aria-label': '곡 길이 상한 사용' } }}
                sx={{ ml: -1 }}
              />
              <TextField
                size='small'
                value={maxText}
                onChange={(e) => setMaxText(e.target.value)}
                disabled={!maxOn}
                error={!maxValid}
                placeholder='6:00'
                sx={{ width: 96 }}
                // `numeric` keypads on phones have no ':' key, so keep the text keyboard.
                slotProps={{ htmlInput: { inputMode: 'text', 'aria-label': '곡 길이 상한' } }}
              />
              <Typography variant='body2' sx={{ color: maxOn ? 'text.primary' : 'text.disabled' }}>
                보다 긴 곡은 신청 불가
              </Typography>
            </Stack>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>취소</Button>
        <Button
          variant='contained'
          disabled={!valid}
          onClick={() =>
            onSave({
              maxApplies,
              dailyLimit: { sareum: parsed.sareum!, chungwoon: parsed.chungwoon! },
              maxSongSeconds: maxOn ? maxSeconds : null,
            })
          }
        >
          설정 적용
        </Button>
      </DialogActions>
    </Dialog>
  )
}

function LimitField({
  label,
  unit,
  checked,
  value,
  error,
  onToggle,
  onChange,
}: {
  label: string
  unit: string
  checked: boolean
  value: string
  error: boolean
  onToggle: (checked: boolean) => void
  onChange: (value: string) => void
}) {
  return (
    <Stack direction='row' spacing={1} sx={{ alignItems: 'center' }}>
      <FormControlLabel
        control={<Checkbox checked={checked} onChange={(e) => onToggle(e.target.checked)} />}
        label={label}
        sx={{ width: 110, flexShrink: 0, mr: 0 }}
      />
      <TextField
        size='small'
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 3))}
        disabled={!checked}
        error={error}
        sx={{ width: 110 }}
        slotProps={{
          htmlInput: { inputMode: 'numeric', 'aria-label': `${label} (${unit})` },
          input: { endAdornment: <InputAdornment position='end'>{unit}</InputAdornment> },
        }}
      />
    </Stack>
  )
}

export default ReveilleManagement
