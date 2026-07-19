import { calculateRatio, normalizeRecipeSteps } from './domain'
import type { RecipeStep } from '@/types'

export interface RecipeTemplate { id: string; name: string; method: string; defaultDose: number; ratio: number; build: (dose: number, ratio: number) => RecipeStep[] }
const pourTemplate = (pours: number) => (dose: number, ratio: number) => {
  const water = Math.round(dose * ratio), bloom = Math.min(water, Math.round(dose * 3))
  const steps: RecipeStep[] = [{ id: 'bloom', order: 1, type: 'bloom', title: 'Bloom', instruction: `Vierte hasta ${bloom} g`, targetStartSeconds: 0, targetEndSeconds: 45, targetEndMassGrams: bloom }]
  for (let index = 1; index <= pours; index += 1) {
    const endMass = index === pours ? water : Math.round(bloom + ((water - bloom) * index) / pours)
    const start = 45 + (index - 1) * 35
    steps.push({ id: `pour-${index}`, order: index + 1, type: 'pour', title: `Vertido ${index}`, instruction: `Vierte hasta ${endMass} g`, targetStartSeconds: start, targetEndSeconds: start + 25, targetEndMassGrams: endMass })
  }
  steps.push({ id: 'drawdown', order: steps.length + 1, type: 'drawdown', title: 'Drawdown', instruction: 'Espera hasta completar el drenaje.', targetStartSeconds: 45 + pours * 35, targetEndSeconds: 180, targetEndMassGrams: water })
  return normalizeRecipeSteps(steps)
}
const immersion = (method: string, seconds: number) => (dose: number, ratio: number) => normalizeRecipeSteps([
  { id: 'prepare', order: 1, type: 'prepare', title: 'Preparar', instruction: `Prepara ${dose} g de café.` },
  { id: 'water', order: 2, type: 'pour', title: 'Añadir agua', instruction: `Añade ${Math.round(dose * ratio)} g de agua.`, targetStartSeconds: 0, targetEndSeconds: 30, targetEndMassGrams: Math.round(dose * ratio) },
  { id: 'immerse', order: 3, type: 'immersion', title: 'Inmersión', instruction: `Deja infusionar en ${method}.`, targetStartSeconds: 30, targetEndSeconds: seconds, targetEndMassGrams: Math.round(dose * ratio) },
  { id: 'finish', order: 4, type: method.includes('AeroPress') ? 'release' : 'finish', title: 'Finalizar', instruction: method.includes('AeroPress') ? 'Presiona de forma suave y constante.' : 'Sirve y evalúa.', targetStartSeconds: seconds, targetEndSeconds: seconds + 30, targetEndMassGrams: Math.round(dose * ratio) },
])

export const recipeTemplates: RecipeTemplate[] = [
  { id: 'v60-one', name: 'V60 de un vertido', method: 'V60', defaultDose: 15, ratio: 16.67, build: pourTemplate(1) },
  { id: 'v60-three', name: 'V60 de tres vertidos', method: 'V60', defaultDose: 15, ratio: 16.67, build: pourTemplate(3) },
  { id: 'v60-five', name: 'V60 de cinco vertidos', method: 'V60', defaultDose: 15, ratio: 16.67, build: pourTemplate(5) },
  { id: 'aeropress', name: 'AeroPress por inmersión', method: 'AeroPress', defaultDose: 15, ratio: 14, build: immersion('AeroPress', 120) },
  { id: 'aeropress-inverted', name: 'AeroPress invertida', method: 'AeroPress', defaultDose: 15, ratio: 14, build: immersion('AeroPress invertida', 120) },
  { id: 'french-press', name: 'Prensa francesa', method: 'Prensa francesa', defaultDose: 30, ratio: 16, build: immersion('prensa francesa', 240) },
  { id: 'clever', name: 'Clever', method: 'Clever', defaultDose: 18, ratio: 16, build: immersion('Clever', 150) },
  { id: 'kalita', name: 'Kalita', method: 'Kalita', defaultDose: 18, ratio: 16, build: pourTemplate(3) },
  { id: 'chemex', name: 'Chemex', method: 'Chemex', defaultDose: 30, ratio: 16, build: pourTemplate(3) },
  { id: 'moka', name: 'Moka', method: 'Moka', defaultDose: 18, ratio: 10, build: immersion('moka', 180) },
  { id: 'espresso', name: 'Espresso', method: 'Espresso', defaultDose: 18, ratio: 2, build: immersion('espresso', 30) },
  { id: 'cold-brew', name: 'Cold brew', method: 'Cold brew', defaultDose: 60, ratio: 10, build: immersion('cold brew', 43_200) },
]

export function instantiateTemplate(id: string, dose?: number, ratio?: number) {
  const template = recipeTemplates.find((item) => item.id === id) ?? recipeTemplates[0]!
  const actualDose = dose ?? template.defaultDose, actualRatio = ratio ?? template.ratio
  return { template, dose: actualDose, water: Math.round(actualDose * actualRatio), ratio: calculateRatio(actualDose, Math.round(actualDose * actualRatio)), steps: template.build(actualDose, actualRatio) }
}
