import * as React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from '@mui/material/styles'
import { Container, LinearProgress } from '@mui/material'

import { Toaster } from 'react-hot-toast'

import { lightTheme, darkTheme } from 'assets/themes'

import Home from 'pages/Home'
import ResponsiveAppBar from 'components/ResponsiveAppBar'

import store from 'store2'
import Lost from 'pages/Lost'
import Notice from 'components/Notice'
import Footer from 'components/Footer'
import { AuthRequired } from 'features/authentication'

// Route-level code splitting: each page downloads only when it is opened.
const Reveille = React.lazy(() => import('pages/Reveille'))
const SignIn = React.lazy(() => import('pages/SignIn'))
const SignUp = React.lazy(() => import('pages/SignUp'))
const PasswordReset = React.lazy(() => import('pages/PasswordReset'))
const SignOut = React.lazy(() => import('pages/SignOut'))
const AboutPrivacy = React.lazy(() => import('pages/AboutPrivacy'))
const LowAuthority = React.lazy(() => import('pages/LowAuthority'))
const Introduction = React.lazy(() => import('pages/Introduction'))
const ReveilleManagement = React.lazy(() => import('pages/ReveilleManage'))
const ReveilleIntroduction = React.lazy(() => import('pages/ReveilleIntroduction'))
const Account = React.lazy(() => import('pages/Account'))

function App() {
  const [isDarkTheme, setIsDarkTheme] = React.useState<boolean | undefined>(true)
  // const [isDarkTheme, setIsDarkTheme] = React.useState<boolean | undefined>(undefined)
  React.useEffect(() => {
    if (isDarkTheme !== undefined) {
      store.set('darkTheme', isDarkTheme)
      setTheme(isDarkTheme ? darkTheme : lightTheme)
    }
  }, [isDarkTheme])

  const [theme, setTheme] = React.useState(darkTheme)

  // React.useEffect(() => {
  //   if (!store.has('darkTheme')) {
  //     store.set('darkTheme', true)
  //   }

  //   setIsDarkTheme(store.get('darkTheme'))
  // }, [])

  return (
    <ThemeProvider theme={theme}>
      <div
        style={{
          background: theme.palette.background.default,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <BrowserRouter>
          <ResponsiveAppBar isDarkTheme={isDarkTheme} setIsDarkTheme={setIsDarkTheme} />
          <Container maxWidth='lg' sx={{ p: 2 }}>
            <React.Suspense fallback={<LinearProgress sx={{ borderRadius: 1 }} />}>
              <Routes>
                <Route path='/' element={<Home />} />
                <Route path='signin' element={<SignIn />} />
                <Route path='signup' element={<SignUp />} />
                <Route path='signout' element={<SignOut />} />
                <Route path='passwordreset' element={<PasswordReset />} />
                <Route path='privacy' element={<AboutPrivacy />} />
                <Route path='introduction'>
                  <Route path='' element={<Introduction />} />
                  <Route path='reveille' element={<ReveilleIntroduction />} />
                </Route>

                <Route path='account' element={<AuthRequired />}>
                  <Route path='' element={<Account />} />
                </Route>
                <Route path='reveille' element={<AuthRequired />}>
                  <Route path='' element={<Reveille />} />
                  <Route element={<AuthRequired authority={['reveilleManager']} />}>
                    <Route path='manage' element={<ReveilleManagement />} />
                  </Route>
                </Route>
                <Route path={'test'} element={<AuthRequired authority={['administrator']} />}>
                  <Route path='lost' element={<Lost />} />
                  <Route
                    path='lowauthority'
                    element={<LowAuthority needed={['administrator']} />}
                  />
                </Route>
                <Route path='*' element={<Lost />} />
              </Routes>
            </React.Suspense>
          </Container>
          <Footer />
        </BrowserRouter>
        <Notice />
      </div>
      <Toaster
        position='bottom-left'
        toastOptions={
          isDarkTheme
            ? {
                style: {
                  background: '#1e1e1e',
                  color: theme.palette.text.primary,
                },
              }
            : undefined
        }
      />
    </ThemeProvider>
  )
}

export default App
