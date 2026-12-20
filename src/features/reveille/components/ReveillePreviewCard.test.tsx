import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueuedMusic } from '../types/reveille'
import ReveillePreviewCard, { HOME_QUEUE_PREVIEW_LIMIT } from './ReveillePreviewCard'

const makeSong = (index: number, overrides: Partial<QueuedMusic> = {}): QueuedMusic => ({
  id: `song-${index}`,
  title: `노래 ${index}`,
  artist: `가수 ${index}`,
  user: `user-${index}`,
  appliedOn: new Date(2026, 11, 20, 7, index),
  duration: 210,
  ...overrides,
})

describe('ReveillePreviewCard', () => {
  it('caps guest preview at 8 songs, supports dorm toggle, and offers sign-in CTA', async () => {
    const onDormitoryChange = vi.fn()
    const onSignIn = vi.fn()
    const items = Array.from({ length: 10 }, (_, i) => makeSong(i + 1))

    render(
      <ReveillePreviewCard
        dormitory='sareum'
        onDormitoryChange={onDormitoryChange}
        items={items}
        signedIn={false}
        onOpenReveille={vi.fn()}
        onSignIn={onSignIn}
      />,
    )

    expect(HOME_QUEUE_PREVIEW_LIMIT).toBe(8)
    for (let i = 1; i <= 8; i++) {
      expect(screen.getByText(`노래 ${i}`)).toBeInTheDocument()
    }
    expect(screen.queryByText('노래 9')).not.toBeInTheDocument()
    expect(screen.queryByText('노래 10')).not.toBeInTheDocument()

    expect(screen.queryByText(/매일 07:00 재생/)).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '청운' }))
    expect(onDormitoryChange).toHaveBeenCalledWith('chungwoon')

    await userEvent.click(screen.getByRole('button', { name: '로그인하고 더 보기' }))
    expect(onSignIn).toHaveBeenCalledTimes(1)
  })

  it('shows day grouping and own chip for signed-in users without misleading truncated summary', () => {
    const items = Array.from({ length: 8 }, (_, i) =>
      makeSong(i + 1, i === 1 ? { user: 'me' } : undefined),
    )

    render(
      <ReveillePreviewCard
        dormitory='sareum'
        onDormitoryChange={vi.fn()}
        items={items}
        limit={{ songs: 5, minutes: null }}
        currentUid='me'
        signedIn
        onOpenReveille={vi.fn()}
        onSignIn={vi.fn()}
      />,
    )

    expect(screen.getByText('내 신청')).toBeInTheDocument()
    // First day group is complete (5 songs × 3:30 = 17:30)
    expect(screen.getByText('5곡 · 17:30')).toBeInTheDocument()
    // Final truncated day group must omit its partial summary count
    expect(screen.queryByText(/3곡/)).not.toBeInTheDocument()
    expect(screen.getByText('상위 8곡까지 표시돼요.')).toBeInTheDocument()
  })

  it('renders empty state and graceful error fallback', () => {
    const { rerender } = render(
      <ReveillePreviewCard
        dormitory='chungwoon'
        onDormitoryChange={vi.fn()}
        items={[]}
        signedIn={false}
        onOpenReveille={vi.fn()}
        onSignIn={vi.fn()}
      />,
    )
    expect(screen.getByText('대기열이 비어 있어요')).toBeInTheDocument()

    rerender(
      <ReveillePreviewCard
        dormitory='chungwoon'
        onDormitoryChange={vi.fn()}
        items={[]}
        error={new Error('permission-denied')}
        signedIn={false}
        onOpenReveille={vi.fn()}
        onSignIn={vi.fn()}
      />,
    )
    expect(screen.getByText(/기상음악 대기열을 불러오지 못했어요/)).toBeInTheDocument()
    expect(screen.getByText(/로그인 후 기상음악 페이지에서 확인할 수 있어요/)).toBeInTheDocument()
  })
})
