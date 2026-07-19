import type { CafeLog, BrewAttempt, Coffee } from '@/types'
import type { ShareCardData } from '../types'

export function cafeLogToShareCardData(
  log: CafeLog,
  coffee?: Coffee | null
): ShareCardData {
  return {
    contentType: 'brew',
    title: `Preparación de ${log.coffeeName}`,
    brewId: log.id,
    coffeeId: log.coffeeId,
    method: log.method,
    coffee: {
      name: log.coffeeName,
      roaster: log.roasterName,
      origin: coffee?.country,
      region: coffee?.originRegion,
      producer: coffee?.producer,
      variety: coffee?.varieties?.join(', '),
      process: coffee?.process,
    },
    parameters: {
      doseG: log.coffeeDose,
      waterG: log.waterAmount,
      ratio: log.ratio ? `1:${log.ratio}` : undefined,
      temperatureC: log.temperature,
      brewTime: log.brewTimeSeconds
        ? `${Math.floor(log.brewTimeSeconds / 60)}:${(log.brewTimeSeconds % 60)
            .toString()
            .padStart(2, '0')}`
        : undefined,
      grind: log.grindSetting,
    },
    equipment: {
      grinder: log.grinder,
      filter: log.filterType,
    },
    sensoryNotes: log.descriptors,
    score: log.score100 || undefined,
    attribution: {
      originalAuthor: log.userDisplayName || log.username,
    },
    publicUrl:
      log.visibility === 'public'
        ? `https://brewitagain.web.app/resultados/${log.id}`
        : undefined,
  }
}

export function brewAttemptToShareCardData(
  attempt: BrewAttempt,
  coffee?: Coffee | null
): ShareCardData {
  return {
    contentType: 'brew',
    title: `Preparación de ${coffee?.name || 'Café'}`,
    brewId: attempt.id,
    coffeeId: attempt.coffeeId,
    method: attempt.method,
    coffee: coffee
      ? {
          name: coffee.name,
          roaster: coffee.roasterName,
          origin: coffee.country,
          region: coffee.originRegion,
          producer: coffee.producer,
          variety: coffee.varieties?.join(', '),
          process: coffee.process,
        }
      : undefined,
    parameters: {
      doseG: attempt.coffeeDoseGrams,
      waterG: attempt.waterInputGrams,
      ratio: attempt.ratioWaterPerCoffee ? `1:${attempt.ratioWaterPerCoffee}` : undefined,
      temperatureC: attempt.waterTemperatureC,
      brewTime: attempt.brewTimeSeconds
        ? `${Math.floor(attempt.brewTimeSeconds / 60)}:${(attempt.brewTimeSeconds % 60)
            .toString()
            .padStart(2, '0')}`
        : undefined,
      grind: attempt.grindSettingRaw,
    },
    equipment: {
      brewer: attempt.brewerModel || attempt.brewerBrand,
      grinder: attempt.grinderModel || attempt.grinderBrand,
      filter: attempt.filterModel || attempt.filterBrand,
    },
    sensoryNotes: attempt.descriptors,
    score: attempt.overallPreference ? attempt.overallPreference * 20 : undefined,
    publicUrl:
      attempt.visibility === 'public'
        ? `https://brewitagain.web.app/resultados/${attempt.legacyCafeLogId || attempt.id}`
        : undefined,
  }
}
