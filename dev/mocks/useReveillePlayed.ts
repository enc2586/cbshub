import { useMockState } from './store'

const useReveillePlayed = () => ({
  data: useMockState((s) => s.played),
  loading: false,
  error: null,
})
export default useReveillePlayed
