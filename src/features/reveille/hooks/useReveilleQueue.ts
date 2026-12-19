import { QueuedMusic } from '../types/reveille'
import { useReveilleCollection } from './useReveilleCollection'

const useReveilleQueue = () =>
  useReveilleCollection<QueuedMusic>('queue', {
    orderField: 'appliedOn',
    direction: 'asc',
    dateFields: ['appliedOn'],
  })

export default useReveilleQueue
