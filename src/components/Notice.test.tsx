import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CONTACT_EMAIL } from 'data/contact'
import { NoticeContent } from './Notice'

describe('NoticeContent', () => {
  it('merges handover and inquiry into one section', () => {
    render(<NoticeContent />)

    expect(screen.getByRole('heading', { name: '운영 이관 및 문의' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '운영 이관' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '문의' })).not.toBeInTheDocument()

    expect(screen.getByText(/인프라와 관리 권한/)).toBeInTheDocument()
    expect(screen.getByText(/문제가 생긴 경우/)).toBeInTheDocument()

    const emailLinks = screen.getAllByRole('link', { name: CONTACT_EMAIL })
    expect(emailLinks).toHaveLength(1)
    expect(emailLinks[0]).toHaveAttribute('href', `mailto:${CONTACT_EMAIL}`)
  })
})
