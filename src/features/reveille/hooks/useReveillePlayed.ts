import { PlayedMusic } from '../types/reveille'
import { useReveilleCollection } from './useReveilleCollection'

const useReveillePlayed = () =>
  useReveilleCollection<PlayedMusic>('played', {
    orderField: 'playedOn',
    direction: 'desc',
    dateFields: ['appliedOn', 'playedOn'],
    max: 30,
  })

export default useReveillePlayed
