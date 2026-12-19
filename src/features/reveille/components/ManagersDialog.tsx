import * as React from 'react'
import {
  Autocomplete,
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Skeleton,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import { PersonRemoveOutlined as RemoveIcon } from '@mui/icons-material'
import toast from 'react-hot-toast'

import { UserData, useStudents } from 'features/authentication'
import { getInfoVersion } from 'utils/getSidVer'
import { formatStudentId } from 'utils/studentId'
import useManagers, { ManagerEntry } from '../hooks/useManagers'
import { grantManager, revokeManager } from '../services/managers'

type Props = { open: boolean; currentUid: string; onClose: () => void }

type Pending = { kind: 'grant' | 'revoke'; user: ManagerEntry }

const describeUser = (user: UserData) => {
  const sid = formatStudentId(user)
  const year = getInfoVersion()
  if (!sid) return ''
  return user.infoVersion && user.infoVersion < year ? `${sid} (${user.infoVersion}년 기준)` : sid
}

/** 관리자 목록: who can manage reveille, hand the role to another student, or take it away. */
function ManagersDialog({ open, currentUid, onClose }: Props) {
  const theme = useTheme()
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'))
  const managers = useManagers(open)
  const [pending, setPending] = React.useState<Pending | null>(null)
  const [saving, setSaving] = React.useState(false)
  const managerIds = React.useMemo(
    () =>
      new Set(
        (managers ?? []).filter((m) => m.authority.includes('reveilleManager')).map((m) => m.id),
      ),
    [managers],
  )

  const confirm = async () => {
    if (!pending) return
    setSaving(true)
    try {
      if (pending.kind === 'grant') {
        await grantManager(pending.user.id)
        toast.success(`${pending.user.name}님을 관리자로 지정했어요`)
      } else {
        await revokeManager(pending.user.id, currentUid)
        toast.success(`${pending.user.name}님의 관리자 권한을 삭제했어요`)
      }
      setPending(null)
    } catch (error) {
      console.error(error)
      toast.error('권한을 바꾸지 못했어요')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Dialog open={open} onClose={onClose} fullWidth maxWidth='xs' fullScreen={isPhone}>
        <DialogTitle>관리자</DialogTitle>
        <DialogContent dividers sx={{ px: 0 }}>
          <List dense disablePadding>
            {managers === undefined
              ? Array.from({ length: 3 }, (_, i) => (
                  <ListItem key={i}>
                    <ListItemText
                      primary={<Skeleton width='40%' />}
                      secondary={<Skeleton width='25%' />}
                    />
                  </ListItem>
                ))
              : managers.map((user) => {
                  const self = user.id === currentUid
                  const isManager = user.authority.includes('reveilleManager')
                  const isAdmin = user.authority.includes('administrator')
                  return (
                    <ListItem
                      key={user.id}
                      secondaryAction={
                        isManager && !self ? (
                          <Tooltip title='권한 삭제'>
                            <IconButton
                              edge='end'
                              aria-label={`${user.name} 관리자 권한 삭제`}
                              onClick={() => setPending({ kind: 'revoke', user })}
                            >
                              <RemoveIcon />
                            </IconButton>
                          </Tooltip>
                        ) : undefined
                      }
                    >
                      <ListItemAvatar>
                        <Avatar sx={{ width: 36, height: 36, fontSize: 15 }}>
                          {user.name?.slice(-2)}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Stack direction='row' spacing={0.75} sx={{ alignItems: 'center' }}>
                            <span>{user.name}</span>
                            {self && <Chip size='small' label='나' color='primary' />}
                            {isAdmin && (
                              <Chip size='small' label='사이트 관리자' variant='outlined' />
                            )}
                          </Stack>
                        }
                        secondary={describeUser(user) || user.email}
                        slotProps={{ primary: { component: 'div', sx: { fontWeight: 600 } } }}
                      />
                    </ListItem>
                  )
                })}
          </List>
          <Divider sx={{ my: 1 }} />
          <Box sx={{ px: 3, pt: 1 }}>
            <Typography variant='subtitle2' sx={{ mb: 1 }}>
              관리자 추가
            </Typography>
            {open && (
              <StudentPicker
                exclude={managerIds}
                onPick={(user) => setPending({ kind: 'grant', user })}
              />
            )}
            <Typography variant='caption' sx={{ display: 'block', mt: 1, color: 'text.secondary' }}>
              관리자끼리는 서로 권한을 주거나 삭제할 수 있어요. 자기 자신의 권한은 삭제할 수 없어요.
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>닫기</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(pending)} onClose={() => !saving && setPending(null)} maxWidth='xs'>
        <DialogTitle>
          {pending?.kind === 'grant'
            ? `${pending.user.name}님을 관리자로 지정할까요?`
            : `${pending?.user.name}님의 관리자 권한을 삭제할까요?`}
        </DialogTitle>
        <DialogContent>
          <Typography variant='body2' sx={{ color: 'text.secondary' }}>
            {pending?.kind === 'grant'
              ? '대기열 재생처리·검열과 설정 변경, 관리자 지정을 할 수 있게 돼요.'
              : '관리 패널에 더 이상 들어올 수 없어요.'}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPending(null)} disabled={saving}>
            취소
          </Button>
          <Button
            variant='contained'
            color={pending?.kind === 'revoke' ? 'error' : 'primary'}
            onClick={confirm}
            loading={saving}
          >
            {pending?.kind === 'grant' ? '지정' : '삭제'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

function StudentPicker({
  exclude,
  onPick,
}: {
  exclude: Set<string>
  onPick: (user: ManagerEntry) => void
}) {
  const students = useStudents()
  const year = getInfoVersion()
  const options = React.useMemo(
    () =>
      Object.entries(students)
        .map(([id, data]) => ({ ...data, id }))
        .filter((user) => !exclude.has(user.id))
        // Current-year students first, then by 학번.
        .sort(
          (a, b) =>
            Number((b.infoVersion ?? 0) >= year) - Number((a.infoVersion ?? 0) >= year) ||
            formatStudentId(a).localeCompare(formatStudentId(b)),
        ),
    [students, exclude, year],
  )

  return (
    <Autocomplete
      options={options}
      value={null}
      blurOnSelect
      clearOnBlur
      getOptionLabel={(user) => `${user.name} ${formatStudentId(user)}`}
      renderOption={({ key, ...props }, user) => (
        <li key={key} {...props}>
          <Stack>
            <Typography variant='body2' sx={{ fontWeight: 600 }}>
              {user.name}
            </Typography>
            <Typography variant='caption' sx={{ color: 'text.secondary' }}>
              {describeUser(user)}
            </Typography>
          </Stack>
        </li>
      )}
      onChange={(_, user) => user && onPick(user)}
      noOptionsText='학생이 없어요'
      renderInput={(params) => (
        <TextField {...params} size='small' placeholder='이름 또는 학번 검색' />
      )}
    />
  )
}

export default ManagersDialog
