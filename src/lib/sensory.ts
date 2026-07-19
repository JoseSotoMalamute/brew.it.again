import type { CafeLog, Coffee, SensoryFamily, SensoryVector } from '@/types'
import { communityProfile } from '@/lib/lab'

const dimensions: (keyof SensoryVector)[] = ['sweetness', 'acidity', 'body', 'intensity', 'fermentation']

export function aggregateCommunity(logs: CafeLog[]) {
  return communityProfile(logs)
}

function jaccard(a: SensoryFamily[], b: SensoryFamily[]) {
  const union = new Set([...a, ...b])
  if (!union.size) return 0
  return [...new Set(a.filter((value) => b.includes(value)))].length / union.size
}

export function compatibility(preference: SensoryVector & { favoriteFamilies: SensoryFamily[] }, coffee: Pick<Coffee, 'roasterFlavorNotes'> & { sensory: SensoryVector }) {
  const numeric = 1 - dimensions.reduce((sum, key) => sum + Math.abs(preference[key] - coffee.sensory[key]) / 5, 0) / dimensions.length
  const families = coffee.roasterFlavorNotes.map((note) => note as SensoryFamily).filter((note) => preference.favoriteFamilies.includes(note))
  const familyScore = jaccard(preference.favoriteFamilies, families)
  const score = Math.round(Math.max(0, Math.min(1, numeric * 0.75 + familyScore * 0.25)) * 100)
  const reason = preference.favoriteFamilies.length ? `Coincide con tu preferencia por perfiles ${preference.favoriteFamilies.slice(0, 2).join(' y ').toLowerCase()}.` : 'Su perfil sensorial se acerca a las intensidades que prefieres.'
  return { score, reason }
}

export interface ActivitySummary { uniqueCoffees: number; logs: number; methods: number; countries: number; naturalCoffees: number; washedCoffees: number; fermentedCoffees: number; appreciatedRecipes: number; communityContributions: number }

export function gamification(activity: ActivitySummary) {
  const levels = [
    { name: 'Primera Taza', at: 0 }, { name: 'Explorador', at: 3 }, { name: 'Entusiasta', at: 10 }, { name: 'Coleccionista de Orígenes', at: 20 }, { name: 'Navegante del Sabor', at: 35 },
  ]
  const current = [...levels].reverse().find((item) => activity.uniqueCoffees >= item.at) ?? levels[0]!
  const next = levels.find((item) => item.at > activity.uniqueCoffees)
  const earnedBadges = [
    activity.logs >= 1 && 'Primera preparación', activity.uniqueCoffees >= 5 && 'Cinco cafés', activity.uniqueCoffees >= 10 && 'Diez cafés', activity.methods >= 3 && 'Tres métodos', activity.countries >= 5 && 'Cinco países', activity.naturalCoffees >= 3 && 'Explorador de naturales', activity.washedCoffees >= 3 && 'Explorador de lavados', activity.fermentedCoffees >= 3 && 'Explorador de fermentaciones', activity.appreciatedRecipes >= 1 && 'Receta apreciada', activity.communityContributions >= 1 && 'Aporte colectivo',
  ].filter(Boolean) as string[]
  return { level: current.name, progress: next ? Math.min(100, Math.round(((activity.uniqueCoffees - current.at) / (next.at - current.at)) * 100)) : 100, earnedBadges, nextMilestones: next ? [`Prueba ${next.at - activity.uniqueCoffees} cafés para llegar a ${next.name}`] : ['Has alcanzado el nivel más alto del MVP'] }
}
