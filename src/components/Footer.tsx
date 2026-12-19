import { Box, Container, Divider, Link, Stack, Typography } from '@mui/material'
import { GitHub as GitHubIcon, MailOutlined as MailIcon } from '@mui/icons-material'
import { Link as RouterLink } from 'react-router-dom'
import { CONTACT_EMAIL, REPOSITORY_URL } from 'data/contact'

function Footer() {
  return (
    <Box component='footer' sx={{ mt: 'auto', pt: 4, color: 'text.primary' }}>
      <Divider />
      <Container maxWidth='lg' sx={{ py: 3, pb: 'calc(24px + env(safe-area-inset-bottom))' }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={{ xs: 1.5, sm: 3 }}
          sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
        >
          <Box>
            <Typography variant='subtitle2' sx={{ fontWeight: 800, letterSpacing: '.15rem' }}>
              CBSHUB
            </Typography>
            <Typography variant='caption' sx={{ color: 'text.secondary' }}>
              충북과학고등학교 기숙사 기상음악 신청·관리 포털
            </Typography>
          </Box>
          <Stack
            direction='row'
            spacing={2}
            useFlexGap
            sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}
          >
            <Link
              href={`mailto:${CONTACT_EMAIL}`}
              underline='hover'
              color='text.secondary'
              variant='body2'
              sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
            >
              <MailIcon fontSize='small' />
              문의 {CONTACT_EMAIL}
            </Link>
            <Link
              component={RouterLink}
              to='/privacy'
              underline='hover'
              color='text.secondary'
              variant='body2'
            >
              개인정보처리방침
            </Link>
            <Link
              href={REPOSITORY_URL}
              target='_blank'
              rel='noreferrer'
              underline='hover'
              color='text.secondary'
              variant='body2'
              sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
            >
              <GitHubIcon fontSize='small' />
              GitHub
            </Link>
          </Stack>
        </Stack>
      </Container>
    </Box>
  )
}

export default Footer
