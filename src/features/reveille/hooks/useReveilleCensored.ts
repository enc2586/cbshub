import { CensoredMusic } from '../types/reveille'
import { useReveilleCollection } from './useReveilleCollection'

const useReveilleCensored = () =>
  useReveilleCollection<CensoredMusic>('censored', {
    orderField: 'censoredOn',
    direction: 'desc',
    dateFields: ['appliedOn', 'censoredOn'],
    sinceDays: 14,
  })

export default useReveilleCensored
