import type { ActiveBag, CafeLog, Coffee, SensoryFamily, SensoryVector, UserPreferences } from '@/types'

export const sensoryDimensions: (keyof SensoryVector)[] = ['sweetness', 'acidity', 'body', 'intensity', 'fermentation']

const labels: Record<string, string> = {
  coffeeDose: 'dosis', waterAmount: 'agua', ratio: 'ratio', temperature: 'temperatura', brewTimeSeconds: 'tiempo',
  grindSetting: 'molienda', method: 'método', pours: 'vertidos', agitation: 'agitación',
}

export function normalizeDescriptor(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ')
}

export function sampleConfidence(users: number) {
  if (users < 3) return { label: 'Muestra inicial' as const, score: Math.min(30, users * 10), reliable: false }
  if (users < 5) return { label: 'Confianza baja' as const, score: 45, reliable: false }
  if (users < 12) return { label: 'Confianza media' as const, score: 68, reliable: true }
  return { label: 'Confianza alta' as const, score: 88, reliable: true }
}

export function changedVariables(previous: CafeLog, current: CafeLog) {
  const keys = ['coffeeDose','waterAmount','ratio','temperature','brewTimeSeconds','grindSetting','method','pours','agitation'] as const
  return keys.filter((key) => String(previous[key] ?? '') !== String(current[key] ?? '')).map((key) => ({
    key, label: labels[key], before: previous[key] ?? '—', after: current[key] ?? '—',
  }))
}

export function comparePreparations(previous: CafeLog, current: CafeLog) {
  const changes = changedVariables(previous, current)
  const ratingChange = Number((current.overallRating - previous.overallRating).toFixed(1))
  const acidityChange = Number((current.acidity - previous.acidity).toFixed(1))
  const changeText = changes.length === 1
    ? `Mantuviste el resto de la receta y cambiaste ${changes[0]!.label} de ${changes[0]!.before} a ${changes[0]!.after}.`
    : changes.length ? `Cambiaste ${changes.map((item) => item.label).join(', ')}.` : 'Repetiste los parámetros registrados.'
  const resultText = ratingChange === 0
    ? 'Coincidió con la misma puntuación.'
    : `Coincidió con una puntuación ${ratingChange > 0 ? 'mayor' : 'menor'} (${previous.overallRating} → ${current.overallRating})${acidityChange ? ` y una acidez percibida ${acidityChange > 0 ? 'mayor' : 'menor'} (${previous.acidity} → ${current.acidity})` : ''}.`
  return { changes, ratingChange, changeText, resultText }
}

function average(logs: CafeLog[], key: keyof SensoryVector) {
  return logs.length ? Number((logs.reduce((sum, log) => sum + log[key], 0) / logs.length).toFixed(1)) : 0
}

function frequencies(values: string[]) {
  const counts = new Map<string, { value: string; count: number }>()
  values.forEach((raw) => { const normalized = normalizeDescriptor(raw); if (!normalized) return; const found = counts.get(normalized); counts.set(normalized, { value: found?.value ?? raw.trim(), count: (found?.count ?? 0) + 1 }) })
  return [...counts.values()].sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
}

export function observedPalate(logs: CafeLog[]) {
  const relevant = logs.filter((log) => log.status === 'published')
  if (!relevant.length) return null
  const best = relevant.filter((log) => log.overallRating >= 4)
  const basis = best.length >= 3 ? best : relevant
  return {
    sensory: Object.fromEntries(sensoryDimensions.map((key) => [key, average(basis, key)])) as unknown as SensoryVector,
    families: frequencies(basis.flatMap((log) => log.flavorFamilies)).slice(0, 4).map((item) => item.value as SensoryFamily),
    methods: frequencies(basis.map((log) => log.method)).slice(0, 3).map((item) => item.value),
    sampleSize: basis.length,
  }
}

export function palateIdentity(logs: CafeLog[]) {
  const profile = observedPalate(logs)
  if (!profile) return { title: 'Paladar en construcción', description: 'Tu identidad aparecerá a medida que registres preparaciones reales.' }
  const [family] = profile.families
  const s = profile.sensory
  let title = 'Perfil balanceado'
  if (family === 'Floral') title = 'Explorador floral y limpio'
  else if (family === 'Tropical' || family === 'Vinoso' || family === 'Fermentado') title = 'Explorador frutal y experimental'
  else if (s.fermentation >= 3.5) title = 'Explorador de fermentaciones'
  else if (s.sweetness >= 4 && s.acidity < 3.5) title = 'Buscador de dulzor clásico'
  else if (s.acidity >= 4 && s.body <= 3) title = 'Paladar cítrico y ligero'
  const description = `Tus mejores registros se concentran en perfiles ${profile.families.slice(0, 2).join(' y ').toLowerCase() || 'balanceados'}, con ${s.sweetness >= 3.5 ? 'dulzor marcado' : 'dulzor moderado'} y ${s.body >= 3.5 ? 'cuerpo presente' : 'cuerpo ligero'}.`
  return { title, description }
}

export function splitPreferences(declared: UserPreferences | null, logs: CafeLog[]) {
  const observed = observedPalate(logs)
  const recent = observedPalate([...logs].sort((a, b) => dateValue(b.createdAt) - dateValue(a.createdAt)).slice(0, 5))
  return { declared, observed, exploration: recent }
}

function jaccard(a: string[], b: string[]) {
  const left = new Set(a.map(normalizeDescriptor)), right = new Set(b.map(normalizeDescriptor)), union = new Set([...left, ...right])
  if (!union.size) return 0
  return [...left].filter((value) => right.has(value)).length / union.size
}

export function palateAffinity(leftLogs: CafeLog[], rightLogs: CafeLog[]) {
  const left = observedPalate(leftLogs), right = observedPalate(rightLogs)
  if (!left || !right) return { score: 0, confidence: 'Muestra insuficiente', sharedFamilies: [], sharedMethods: [], differences: [] }
  const numeric = 1 - sensoryDimensions.reduce((sum, key) => sum + Math.abs(left.sensory[key] - right.sensory[key]) / 5, 0) / sensoryDimensions.length
  const family = jaccard(left.families, right.families), method = jaccard(left.methods, right.methods)
  const penalty = Math.min(1, Math.min(left.sampleSize, right.sampleSize) / 5)
  const score = Math.round((numeric * .6 + family * .25 + method * .15) * penalty * 100)
  const sharedFamilies = left.families.filter((item) => right.families.includes(item))
  const sharedMethods = left.methods.filter((item) => right.methods.includes(item))
  const differences = sensoryDimensions.filter((key) => Math.abs(left.sensory[key] - right.sensory[key]) >= 1).map((key) => `${labels[key] ?? key}: ${left.sensory[key]} vs ${right.sensory[key]}`)
  return { score, confidence: penalty < 1 ? 'Afinidad provisional' : 'Afinidad consistente', sharedFamilies, sharedMethods, differences }
}

export function communityProfile(logs: CafeLog[]) {
  const publicLogs = logs.filter((log) => log.visibility === 'public' && log.status === 'published').slice(0, 100)
  const byUser = new Map<string, CafeLog[]>()
  publicLogs.forEach((log) => byUser.set(log.userId, [...(byUser.get(log.userId) ?? []), log]))
  const users = [...byUser.values()].map((items) => ({
    ...Object.fromEntries(sensoryDimensions.map((key) => [key, average(items, key)])) as unknown as SensoryVector,
    rating: items.reduce((sum, item) => sum + item.overallRating, 0) / items.length,
    repurchase: items.filter((item) => item.repurchase).length / items.length,
  }))
  const center = (key: keyof SensoryVector) => users.length ? users.reduce((sum, item) => sum + item[key], 0) / users.length : 0
  const sensory = Object.fromEntries(sensoryDimensions.map((key) => [key, Number(center(key).toFixed(1))])) as unknown as SensoryVector
  const consensus = Object.fromEntries(sensoryDimensions.map((key) => {
    const deviation = users.length ? users.reduce((sum, item) => sum + Math.abs(item[key] - sensory[key]), 0) / users.length : 0
    return [key, { value: sensory[key], dispersion: Number(deviation.toFixed(1)), level: deviation <= .55 ? 'Alto' : deviation <= 1.05 ? 'Medio' : 'Bajo' }]
  })) as Record<keyof SensoryVector, { value: number; dispersion: number; level: string }>
  const high = users.filter((item) => item.rating >= 4.5).length, low = users.filter((item) => item.rating < 3).length
  const confidence = sampleConfidence(byUser.size)
  return {
    preparations: publicLogs.length, users: byUser.size, reliable: confidence.reliable, confidence, sensory, consensus,
    rating: users.length ? Number((users.reduce((sum, item) => sum + item.rating, 0) / users.length).toFixed(1)) : 0,
    repurchase: users.length ? Math.round(users.reduce((sum, item) => sum + item.repurchase, 0) / users.length * 100) : 0,
    families: frequencies(publicLogs.flatMap((log) => log.flavorFamilies)).slice(0, 5),
    descriptors: frequencies(publicLogs.flatMap((log) => log.descriptors)).slice(0, 8),
    polarization: users.length >= 5 && high / users.length >= .35 && low / users.length >= .2 ? { high: Math.round(high / users.length * 100), low: Math.round(low / users.length * 100) } : null,
  }
}

export function replicability(rootId: string, logs: CafeLog[]) {
  const replications = logs.filter((log) => log.parentCafeLogId === rootId || log.rootCafeLogId === rootId)
  const exact = replications.filter((log) => log.replicationType === 'exact').length
  const successful = replications.filter((log) => log.overallRating >= 4).length
  return { total: replications.length, exact, variants: replications.length - exact, successRate: replications.length ? Math.round(successful / replications.length * 100) : 0 }
}

export function nextAdjustment(logs: CafeLog[], current: CafeLog) {
  const prior = logs.filter((log) => log.coffeeId === current.coffeeId && log.id !== current.id).sort((a, b) => dateValue(b.createdAt) - dateValue(a.createdAt))[0]
  if (!prior) return { title: 'Repite para crear una referencia', reason: 'Una segunda preparación permitirá comparar un cambio a la vez.' }
  if (current.overallRating >= 4.5) return { title: 'Podrías mantener esta receta', reason: 'Fue una de tus mejores puntuaciones para este café.' }
  if (current.acidity >= 4.5 && current.temperature > 0) return { title: 'Podrías probar 1–2 °C menos', reason: 'En esta taza percibiste una acidez alta; cambia solo la temperatura para observar la diferencia.' }
  if (current.body >= 4.5 && current.ratio > 0) return { title: 'Podrías aumentar levemente el ratio', reason: 'Para explorar una taza más ligera sin cambiar varias variables a la vez.' }
  if (current.sweetness <= 2.5 && current.grindSetting) return { title: 'Podrías ajustar un punto la molienda', reason: 'Haz un cambio pequeño y conserva dosis, agua y temperatura para comparar.' }
  return { title: 'Cambia una sola variable', reason: `En tu registro anterior diste ${prior.overallRating}/5. Mantener el resto constante hará más legible el siguiente intento.` }
}

export function routeProgress(logs: CafeLog[], coffees: Coffee[]) {
  const used = coffees.filter((coffee) => logs.some((log) => log.coffeeId === coffee.id))
  const processes = new Set(used.map((coffee) => normalizeDescriptor(coffee.process)))
  const targets = ['lavado','natural','honey','anaerobico','cofermentado']
  return { name: 'Ruta de procesos', completed: targets.filter((item) => [...processes].some((value) => value.includes(item))).length, total: targets.length }
}

export function earnedBadges(logs: CafeLog[], bags: ActiveBag[] = []) {
  return [
    { name: 'Primera preparación', earned: logs.length >= 1, progress: Math.min(logs.length, 1), target: 1 },
    { name: 'Primera revelación', earned: logs.some((log) => log.blindTasting), progress: logs.some((log) => log.blindTasting) ? 1 : 0, target: 1 },
    { name: 'Cambio controlado', earned: bags.some((bag) => logs.filter((log) => log.activeBagId === bag.id).length >= 2), progress: Math.min(2, Math.max(0, ...bags.map((bag) => logs.filter((log) => log.activeBagId === bag.id).length))), target: 2 },
    { name: 'Cinco catas sin pistas', earned: logs.filter((log) => log.blindTasting).length >= 5, progress: Math.min(5, logs.filter((log) => log.blindTasting).length), target: 5 },
  ]
}

export function weeklySummary(logs: CafeLog[], coffees: Coffee[], now = new Date()) {
  const start = new Date(now); start.setDate(start.getDate() - 7)
  const recent = logs.filter((log) => dateValue(log.createdAt ?? log.brewedAt) >= start.getTime())
  const best = [...recent].sort((a, b) => b.overallRating - a.overallRating)[0]
  const descriptor = frequencies(recent.flatMap((log) => log.descriptors))[0]?.value
  const coffee = coffees.find((item) => item.id === best?.coffeeId)
  return { count: recent.length, best: best ? `${coffee?.name ?? best.coffeeName} en ${best.method}` : null, descriptor: descriptor ?? null }
}

function dateValue(value: CafeLog['createdAt'] | CafeLog['brewedAt']) {
  if (!value) return 0
  if (value instanceof Date) return value.getTime()
  if (typeof value === 'string') return new Date(value).getTime()
  return value.toMillis()
}
