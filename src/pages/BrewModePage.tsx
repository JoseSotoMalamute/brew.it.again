import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { BrewPreflight } from '@/features/brewprint/components/BrewPreflight'
import { legacyCafeLogToBrewProtocol } from '@/features/brewprint'
import { getCafeLog } from '@/services/data'

export function BrewModePage() {
  const { logId = '' } = useParams()
  const { data: log, isLoading } = useQuery({ queryKey: ['cafe-log', logId], queryFn: () => getCafeLog(logId) })
  return <BrewPreflight
    loading={isLoading}
    context={log ? {
      coffeeId: log.coffeeId,
      coffeeName: log.coffeeName,
      coffeeLotId: undefined,
      defaultActiveBagId: log.activeBagId ?? undefined,
      protocol: legacyCafeLogToBrewProtocol(log),
      legacyCafeLogId: log.id,
      temperatureC: log.temperature,
      grind: [log.grinder, log.grindSetting].filter(Boolean).join(' · '),
    } : null}
  />
}
