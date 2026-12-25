import { CircularProgress, Paper, Stack, Typography } from '@mui/material'

function ValidateAuth() {
  return (
    <Stack sx={{ alignItems: 'center', mt: 8, px: 2 }}>
      <Paper
        role='status'
        aria-live='polite'
        sx={{ p: 4, maxWidth: 400, width: '100%', borderRadius: 3 }}
      >
        <Stack spacing={2.5} sx={{ alignItems: 'center', textAlign: 'center' }}>
          <CircularProgress size={44} aria-label='권한 검증 중' />
          <Typography variant='h5'>권한 검증 중...</Typography>
          <Typography variant='body2' sx={{ color: 'text.secondary' }}>
            이 화면이 오래 지속되면 새로고침하세요
          </Typography>
        </Stack>
      </Paper>
    </Stack>
  )
}

export default ValidateAuth
