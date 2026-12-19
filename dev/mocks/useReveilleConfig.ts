import { useMockState } from './store'

const useReveilleConfig = () => useMockState((s) => s.config)
export default useReveilleConfig
