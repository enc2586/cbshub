import { afterEach, describe, expect, it, vi } from 'vitest'
import { MusicSearchError, isSameMusic, parseItunesResults, searchMusic } from './musicSearch'

const track = (overrides: Record<string, unknown> = {}) => ({
  wrapperType: 'track',
  kind: 'song',
  trackId: 1,
  trackName: 'Through the Night',
  artistName: 'IU',
  collectionName: 'Palette',
  artworkUrl100: 'https://example.com/100.jpg',
  ...overrides,
})

describe('parseItunesResults', () => {
  it('maps songs and skips music videos / podcasts', () => {
    const songs = parseItunesResults({
      results: [
        track(),
        track({ kind: 'music-video', trackId: 2, trackName: 'MV' }),
        track({ kind: 'podcast', trackId: 3, trackName: 'Pod' }),
      ],
    })
    expect(songs).toEqual([
      {
        id: '1',
        name: 'Through the Night',
        artist: 'IU',
        album: 'Palette',
        artworkUrl: 'https://example.com/100.jpg',
        durationMs: undefined,
      },
    ])
  })

  it('dedupes the same song released on several albums', () => {
    const songs = parseItunesResults({
      results: [
        track(),
        track({ trackId: 2, collectionName: 'Palette (Deluxe)' }),
        track({ trackId: 3, trackName: 'through  the night ' }),
        track({ trackId: 4, trackName: 'Blueming' }),
      ],
    })
    expect(songs.map((s) => s.id)).toEqual(['1', '4'])
  })

  it('tolerates malformed payloads', () => {
    expect(parseItunesResults(null)).toEqual([])
    expect(parseItunesResults({})).toEqual([])
    expect(parseItunesResults({ results: [{ kind: 'song' }] })).toEqual([])
  })
})

describe('searchMusic', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('queries the iTunes API without any key', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ results: [track()] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const songs = await searchMusic('  아이유 밤편지 ')
    expect(songs).toHaveLength(1)
    const url = new URL(fetchMock.mock.calls[0][0])
    expect(url.origin + url.pathname).toBe('https://itunes.apple.com/search')
    expect(url.searchParams.get('term')).toBe('아이유 밤편지')
    expect(url.searchParams.get('entity')).toBe('song')
    expect(url.searchParams.has('api_key')).toBe(false)
  })

  it('does not hit the network for an empty query', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    expect(await searchMusic('   ')).toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    [403, 'rate-limit'],
    [429, 'rate-limit'],
    [500, 'server'],
  ])('turns HTTP %i into a %s error', async (status, reason) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status })))
    await expect(searchMusic('x')).rejects.toMatchObject({ name: 'MusicSearchError', reason })
  })

  it('reports network failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const error = await searchMusic('x').catch((e) => e)
    expect(error).toBeInstanceOf(MusicSearchError)
    expect(error.reason).toBe('network')
  })
})

describe('isSameMusic', () => {
  it('ignores case and extra whitespace', () => {
    expect(
      isSameMusic({ name: 'Ditto ', artist: 'NewJeans' }, { name: 'ditto', artist: 'newjeans' }),
    ).toBe(true)
    expect(
      isSameMusic({ name: 'Ditto', artist: 'NewJeans' }, { name: 'OMG', artist: 'NewJeans' }),
    ).toBe(false)
  })
})
