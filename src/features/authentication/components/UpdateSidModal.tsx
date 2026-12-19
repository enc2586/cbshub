import * as React from 'react'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from '@mui/material'
import { signOut } from 'firebase/auth'
import { deleteField, doc, updateDoc } from 'firebase/firestore'
import toast from 'react-hot-toast'
import { db } from 'services/firestore'
import { describeStudentId, parseStudentId } from 'utils/studentId'
import { auth } from '../services/auth'
import { isStudentIdTaken } from '../services/studentRecords'

export default function UpdateSidModal({
  requiredInfoVer,
  uid,
}: {
  requiredInfoVer: number
  uid: string
}) {
  const [sid, setSid] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)
  const parsed = parseStudentId(sid)

  const handleSave = async () => {
    if (!parsed) return
    setSaving(true)
    setError(null)
    try {
      if (await isStudentIdTaken(parsed, requiredInfoVer, uid)) {
        setError('이 학번으로 이미 업데이트한 계정이 있어요. 학번을 확인해주세요.')
        return
      }
      // The dialog unmounts by itself once the live user document has the new infoVersion.
      await updateDoc(doc(db, 'user', uid), {
        grade: parsed.grade,
        classNo: parsed.classNo,
        numberInClass: parsed.numberInClass,
        number: deleteField(),
        infoVersion: requiredInfoVer,
      })
      toast.success('학적을 업데이트했어요')
    } catch (e) {
      console.error(e)
      setError('저장하지 못했어요. 잠시 후 다시 시도해주세요.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open fullWidth maxWidth='xs'>
      <DialogTitle>학적 업데이트</DialogTitle>
      <DialogContent>
        <DialogContentText variant='body2'>
          {requiredInfoVer}학년도 학번을 입력해주세요.
        </DialogContentText>
        <TextField
          autoFocus
          required
          fullWidth
          margin='dense'
          variant='standard'
          label='학번'
          placeholder='2107'
          value={sid}
          error={Boolean(error) || (sid.length === 4 && !parsed)}
          helperText={error ?? describeStudentId(sid)}
          onChange={(e) => {
            setError(null)
            setSid(e.target.value.replace(/\D/g, '').slice(0, 4))
          }}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 4 } }}
        />
      </DialogContent>
      <DialogActions>
        <Button color='inherit' onClick={() => signOut(auth)} disabled={saving}>
          로그아웃
        </Button>
        <Button onClick={handleSave} variant='contained' disabled={!parsed} loading={saving}>
          업데이트
        </Button>
      </DialogActions>
    </Dialog>
  )
}
