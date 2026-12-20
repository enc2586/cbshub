import { QueuedMusic } from '../types/reveille'
import { useReveilleCollection } from './useReveilleCollection'

const useReveilleQueue = (options?: { max?: number; enabled?: boolean }) =>
  useReveilleCollection<QueuedMusic>('queue', {
    orderField: 'appliedOn',
    direction: 'asc',
    dateFields: ['appliedOn'],
    max: options?.max,
    enabled: options?.enabled,
  })

export default useReveilleQueue
