import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MusicSearch from './MusicSearch'
import { MusicSearchError } from '../services/musicSearch'

const result = { id: '1', name: 'Ditto', artist: 'NewJeans', album: 'OMG' }

describe('MusicSearch', () => {
  it('shows results and lets the student pick one', async () => {
    const onSelect = vi.fn()
    render(
      <MusicSearch onSelect={onSelect} onManualEntry={vi.fn()} search={async () => [result]} />,
    )
    await userEvent.type(screen.getByLabelText('음악 검색어'), 'ditto{Enter}')
    await userEvent.click(await screen.findByText('Ditto'))
    expect(onSelect).toHaveBeenCalledWith(result)
  })

  it('recovers from a failed search instead of spinning forever', async () => {
    const search = vi
      .fn()
      .mockRejectedValueOnce(new MusicSearchError('검색 요청이 너무 많아요.', 'rate-limit'))
      .mockResolvedValueOnce([result])
    render(<MusicSearch onSelect={vi.fn()} onManualEntry={vi.fn()} search={search} />)

    await userEvent.type(screen.getByLabelText('음악 검색어'), 'ditto{Enter}')
    expect(await screen.findByText('검색 요청이 너무 많아요.')).toBeInTheDocument()
    // The search button is usable again (the old page left it disabled forever).
    expect(screen.getByRole('button', { name: '검색' })).toBeEnabled()

    await userEvent.click(screen.getByRole('button', { name: '다시 시도' }))
    expect(await screen.findByText('Ditto')).toBeInTheDocument()
    expect(search).toHaveBeenLastCalledWith('ditto', expect.any(AbortSignal))
  })

  it('offers manual entry when nothing is found', async () => {
    const onManualEntry = vi.fn()
    render(<MusicSearch onSelect={vi.fn()} onManualEntry={onManualEntry} search={async () => []} />)
    await userEvent.type(screen.getByLabelText('음악 검색어'), '없는노래{Enter}')
    expect(await screen.findByText('‘없는노래’ 검색 결과가 없어요')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /직접 입력하기/ }))
    expect(onManualEntry).toHaveBeenCalledWith('없는노래')
  })
})
