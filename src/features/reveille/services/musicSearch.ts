import { SearchedMusic } from '../types/reveille'

/**
 * Song search backed by the public iTunes Search API.
 *
 * Why iTunes: Last.fm started requiring a paid Pro subscription for every non-scrobble API
 * call on 2026-12-01, which broke search for everyone. iTunes needs no API key, allows
 * browser requests (CORS `*`) and has good coverage of Korean and international music.
 *
 * Note: the KR storefront only returns music videos for song searches, so we query the
 * default storefront. Some Korean tracks therefore come back with their English title
 * (e.g. 밤편지 → "Through the Night"); the manual-entry form covers those cases.
 */
const ITUNES_SEARCH_URL = 'https://itunes.apple.com/search'
const REQUEST_TIMEOUT_MS = 8000
const MAX_RESULTS = 20

export class MusicSearchError extends Error {
  constructor(
    message: string,
    readonly reason: 'network' | 'timeout' | 'server' | 'rate-limit',
  ) {
    super(message)
    this.name = 'MusicSearchError'
  }
}

type ItunesTrack = {
  wrapperType?: string
  kind?: string
  trackId?: number
  trackName?: string
  artistName?: string
  collectionName?: string
  artworkUrl100?: string
  artworkUrl60?: string
  trackTimeMillis?: number
}

const normalizePart = (value: string) => value.toLowerCase().replace(/\s+/g, ' ').trim()
const normalizeKey = (music: Pick<SearchedMusic, 'name' | 'artist'>) =>
  `${normalizePart(music.name)}\u0000${normalizePart(music.artist)}`

export function parseItunesResults(payload: unknown): SearchedMusic[] {
  const results = (payload as { results?: ItunesTrack[] } | null)?.results
  if (!Array.isArray(results)) return []

  const seen = new Set<string>()
  const songs: SearchedMusic[] = []
  for (const track of results) {
    if (track.kind !== 'song' || !track.trackName || !track.artistName) continue

    const music: SearchedMusic = {
      id: String(track.trackId ?? `${track.trackName}-${track.artistName}`),
      name: track.trackName.trim(),
      artist: track.artistName.trim(),
      album: track.collectionName?.trim(),
      artworkUrl: track.artworkUrl100 ?? track.artworkUrl60,
      durationMs: track.trackTimeMillis,
    }

    // The same song often appears on several albums (single, album, deluxe…). Keep the first.
    const key = normalizeKey(music)
    if (seen.has(key)) continue
    seen.add(key)
    songs.push(music)
    if (songs.length >= MAX_RESULTS) break
  }
  return songs
}

export async function searchMusic(query: string, signal?: AbortSignal): Promise<SearchedMusic[]> {
  const term = query.trim()
  if (term === '') return []

  const params = new URLSearchParams({
    term,
    media: 'music',
    entity: 'song',
    limit: '40',
    lang: 'ko_kr',
  })

  const timeout = new AbortController()
  const timer = setTimeout(() => timeout.abort(), REQUEST_TIMEOUT_MS)
  const onAbort = () => timeout.abort()
  signal?.addEventListener('abort', onAbort)

  let response: Response
  try {
    response = await fetch(`${ITUNES_SEARCH_URL}?${params}`, { signal: timeout.signal })
  } catch (error) {
    if (signal?.aborted) throw error
    if (timeout.signal.aborted) {
      throw new MusicSearchError('검색 서버가 응답하지 않아요.', 'timeout')
    }
    throw new MusicSearchError('인터넷 연결을 확인해주세요.', 'network')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }

  if (response.status === 403 || response.status === 429) {
    throw new MusicSearchError('검색 요청이 너무 많아요. 잠시 후 다시 시도해주세요.', 'rate-limit')
  }
  if (!response.ok) {
    throw new MusicSearchError(`검색 서버 오류가 발생했어요. (${response.status})`, 'server')
  }

  return parseItunesResults(await response.json())
}

export const isSameMusic = (
  a: Pick<SearchedMusic, 'name' | 'artist'>,
  b: Pick<SearchedMusic, 'name' | 'artist'>,
) => normalizeKey(a) === normalizeKey(b)
