import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueuedMusic, ReveilleConfig } from 'features/reveille/types/reveille'
import { UserData } from 'features/authentication'
import Home from './Home'

const mockUseAuth = vi.fn()
const mockUseUserData = vi.fn()
const mockUseReveilleQueue = vi.fn()
const mockUseReveilleConfig = vi.fn()

vi.mock('features/authentication', () => ({
  useAuth: () => mockUseAuth(),
  useUserData: () => mockUseUserData(),
}))

vi.mock('features/reveille/hooks/useReveilleQueue', () => ({
  default: (options?: { max?: number; enabled?: boolean }) => mockUseReveilleQueue(options),
}))

vi.mock('features/reveille/hooks/useReveilleConfig', () => ({
  default: (enabled?: boolean) => mockUseReveilleConfig(enabled),
}))

const makeQueue = (prefix: string, count: number): QueuedMusic[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `${prefix}-${i + 1}`,
    title: `${prefix} 곡 ${i + 1}`,
    artist: `${prefix} 가수 ${i + 1}`,
    user: `u-${i + 1}`,
    appliedOn: new Date(2026, 11, 20, 7, i),
    duration: 200,
  }))

const renderHome = () =>
  render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>,
  )

describe('Home', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseReveilleQueue.mockReturnValue({
      data: {
        sareum: makeQueue('사름', 10),
        chungwoon: makeQueue('청운', 9),
      },
      loading: false,
      error: null,
    })
    mockUseReveilleConfig.mockReturnValue(undefined)
  })

  it('removes meal widget and mileage shortcut, keeps 5 school links, and lets guests preview 8 songs per dorm', async () => {
    mockUseAuth.mockReturnValue(null)
    mockUseUserData.mockReturnValue(null)

    renderHome()

    expect(mockUseReveilleQueue).toHaveBeenCalledWith({ max: 8, enabled: true })
    expect(mockUseReveilleConfig).toHaveBeenCalledWith(false)

    // Meal widget and green mileage shortcut are removed.
    expect(screen.queryByText('급식')).not.toBeInTheDocument()
    expect(screen.queryByText(/상벌점|그린마일리지/)).not.toBeInTheDocument()
    expect(document.querySelector('a[href*="smileschool"]')).toBeNull()

    // Remaining 5 external links use safe anchor attributes.
    const expectedLinks = [
      ['학생관리시스템', 'https://cbsh.edu-set.com/'],
      ['급식 일정', 'https://school.cbe.go.kr/cbs-h/M01050705/'],
      ['학생시간표', 'http://xn--s39aj90b0nb2xw6xh.kr/'],
      ['학사일정', 'https://school.cbe.go.kr/cbs-h/M010407/'],
      ['학교 홈페이지', 'https://school.cbe.go.kr/cbs-h'],
    ] as const
    for (const [label, href] of expectedLinks) {
      const link = screen.getByRole('link', { name: label })
      expect(link).toHaveAttribute('href', href)
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noreferrer')
    }

    // Guest sees up to 8 songs for 사름학사.
    expect(screen.getByText('사름 곡 1')).toBeInTheDocument()
    expect(screen.getByText('사름 곡 8')).toBeInTheDocument()
    expect(screen.queryByText('사름 곡 9')).not.toBeInTheDocument()

    // Switch to 청운학사 and verify up to 8 songs.
    await userEvent.click(screen.getByRole('button', { name: '청운' }))
    expect(screen.getByText('청운 곡 1')).toBeInTheDocument()
    expect(screen.getByText('청운 곡 8')).toBeInTheDocument()
    expect(screen.queryByText('청운 곡 9')).not.toBeInTheDocument()
  })

  it('shows account hub and manage shortcut for signed-in reveille manager', () => {
    const managerData: UserData = {
      authority: ['student', 'reveilleManager'],
      agreedTermsAt: new Date(2026, 2, 1),
      email: 'mgr@cbsh.kr',
      name: '홍길동',
      sex: true,
      grade: 2,
      classNo: 1,
      numberInClass: 7,
      infoVersion: 2026,
    }
    const config: ReveilleConfig = {
      bannedUsers: {},
      maxReveilleApplies: { default: 5 },
      playsPerDay: { sareum: 5, chungwoon: 5 },
    }
    mockUseAuth.mockReturnValue({ uid: 'mgr-1' })
    mockUseUserData.mockReturnValue(managerData)
    mockUseReveilleConfig.mockReturnValue(config)

    renderHome()

    expect(mockUseReveilleConfig).toHaveBeenCalledWith(true)
    expect(screen.getByText('홍길동님')).toBeInTheDocument()
    expect(screen.getByText('2107 · 사름학사')).toBeInTheDocument()
    expect(screen.getByText('관리자')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '기상음악 신청하기' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '기상음악 관리 패널' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '내 정보' })).toBeInTheDocument()
  })
})
