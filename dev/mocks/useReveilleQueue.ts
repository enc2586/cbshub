import { useMockState } from './store'

const useReveilleQueue = () => ({ data: useMockState((s) => s.queue), loading: false, error: null })
export default useReveilleQueue
