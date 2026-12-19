import { ToggleButton, ToggleButtonGroup } from '@mui/material'
import { Dormitory } from 'types/dormitories'

export const dormitoryNames: Record<Dormitory, string> = { chungwoon: '청운', sareum: '사름' }

function DormitoryToggle({
  value,
  onChange,
  fullWidth,
}: {
  value: Dormitory
  onChange: (value: Dormitory) => void
  fullWidth?: boolean
}) {
  return (
    <ToggleButtonGroup
      color='primary'
      size='small'
      exclusive
      fullWidth={fullWidth}
      value={value}
      onChange={(_, next: Dormitory | null) => next && onChange(next)}
      aria-label='기숙사 선택'
    >
      <ToggleButton value='chungwoon' sx={{ px: 2, fontWeight: 700 }}>
        {dormitoryNames.chungwoon}
      </ToggleButton>
      <ToggleButton value='sareum' sx={{ px: 2, fontWeight: 700 }}>
        {dormitoryNames.sareum}
      </ToggleButton>
    </ToggleButtonGroup>
  )
}

export default DormitoryToggle
