import { useMockState } from './store'

const useReveilleCensored = () => ({
  data: useMockState((s) => s.censored),
  loading: false,
  error: null,
})
export default useReveilleCensored
