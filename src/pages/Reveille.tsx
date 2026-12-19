import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'

import { Dormitory } from 'types/dormitories'
import {
  ReveilleBoard,
  useReveilleCensored,
  useReveilleConfig,
  useReveillePlayed,
  useReveilleQueue,
} from 'features/reveille'
import { useAuth, useUserData } from 'features/authentication'
import { getDefaultDormitory } from 'features/reveille/utils/dormitory'
import { applyReveille, isBanned, removeReveille } from 'features/reveille/services/reveilleDb'
import {
  dayShortLabel,
  estimateDayFor,
  getBanDueDate,
  getDailyLimits,
  getMaxApplies,
  getMaxSongSeconds,
} from 'features/reveille/utils/schedule'
import { minuteFormat } from 'utils/datetimeFormatter'

function Reveille() {
  const navigate = useNavigate()
  const user = useAuth()
  const userData = useUserData()
  const config = useReveilleConfig()
  const queue = useReveilleQueue()
  const played = useReveillePlayed()
  const censored = useReveilleCensored()

  const [dormitory, setDormitory] = React.useState<Dormitory>('sareum')
  const dormitoryTouched = React.useRef(false)
  React.useEffect(() => {
    if (userData && !dormitoryTouched.current) setDormitory(getDefaultDormitory(userData))
  }, [userData])

  React.useEffect(() => {
    if (queue.error) toast.error('대기열을 불러오지 못했어요. 새로고침해보세요.')
  }, [queue.error])

  const uid = user?.uid
  const maxApplies = getMaxApplies(uid, config)
  const limits = React.useMemo(() => getDailyLimits(config), [config])
  const maxSongSeconds = getMaxSongSeconds(config)
  const canManage = Boolean(
    userData?.authority?.some((a) => a === 'reveilleManager' || a === 'administrator'),
  )

  const handleApply = async (dorm: Dormitory, music: Parameters<typeof applyReveille>[2]) => {
    if (!user || !userData || !config) {
      toast.error('사용자 정보를 불러오지 못했어요. 새로고침해보세요!')
      throw new Error('missing user data')
    }
    const banDueDate = isBanned(user.uid, config)
    if (banDueDate) {
      toast.error(minuteFormat(banDueDate) + '까지 밴으로 인해 신청이 제한됩니다')
      throw new Error('banned')
    }
    const myApplies = [...queue.data.sareum, ...queue.data.chungwoon].filter(
      (m) => m.user === user.uid,
    ).length
    if (myApplies >= maxApplies) {
      toast.error(`신청 상한은 ${maxApplies}곡이에요.`)
      throw new Error('limit')
    }

    const seconds = music.durationMs ? Math.round(music.durationMs / 1000) : undefined
    if (maxSongSeconds && seconds && seconds > maxSongSeconds) {
      toast.error('너무 긴 곡이에요.')
      throw new Error('too long')
    }
    const day = estimateDayFor(queue.data[dorm], limits[dorm], seconds)
    try {
      await applyReveille(user.uid, dorm, music, userData.name)
      toast.success(`신청 완료 · ${dayShortLabel(day)} 재생 예정`)
    } catch (error) {
      toast.error('신청에 실패했어요. 잠시 후 다시 시도해주세요.')
      throw error
    }
  }

  const handleRemove = async (dorm: Dormitory, music: { id: string }) => {
    try {
      await removeReveille(dorm, music.id)
      toast.success('신청을 취소했어요')
    } catch (error) {
      toast.error('취소에 실패했어요')
      throw error
    }
  }

  return (
    <ReveilleBoard
      dormitory={dormitory}
      onDormitoryChange={(next) => {
        dormitoryTouched.current = true
        setDormitory(next)
      }}
      queues={queue.data}
      played={played.data}
      censored={censored.data}
      loading={{ queue: queue.loading, played: played.loading, censored: censored.loading }}
      limits={limits}
      maxSongSeconds={maxSongSeconds}
      currentUid={uid}
      maxApplies={maxApplies}
      banDueDate={uid ? getBanDueDate(uid, config) : null}
      canManage={canManage}
      onOpenManage={() => navigate('/reveille/manage')}
      onApply={handleApply}
      onRemove={handleRemove}
    />
  )
}

export default Reveille
