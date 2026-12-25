import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import ValidateAuth from './ValidateAuth'

describe('ValidateAuth', () => {
  it('renders an accessible loading status without external assets', () => {
    render(<ValidateAuth />)

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: '권한 검증 중' })).toBeInTheDocument()
    expect(screen.getByText('권한 검증 중...')).toBeInTheDocument()
    expect(screen.getByText('이 화면이 오래 지속되면 새로고침하세요')).toBeInTheDocument()
  })
})
