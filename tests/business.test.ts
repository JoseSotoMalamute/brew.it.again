import { describe, expect, it } from 'vitest'
import { aggregateCommunity, compatibility, gamification } from '@/lib/sensory'
import { changedVariables, comparePreparations, earnedBadges, nextAdjustment, normalizeDescriptor, observedPalate, palateAffinity, replicability, routeProgress, sampleConfidence, splitPreferences, weeklySummary } from '@/lib/lab'
import { calculateRatio, coffeeEditionLabel, formatRoastMonth, normalizeText, searchKeywords } from '@/lib/utils'
import { cafeLogSchema, usernameSchema } from '@/lib/validation'
import { isCoffeeImageDataUrl, MAX_COFFEE_IMAGE_CHARS } from '@/lib/coffee-image'
import type { CafeLog, Coffee, SensoryFamily } from '@/types'

const coffeeFixture = { roasterFlavorNotes: ['Frutal', 'Cítrico'], sensory: { sweetness: 4, acidity: 4, body: 3, intensity: 3, fermentation: 2 } } satisfies Pick<Coffee, 'roasterFlavorNotes'> & { sensory: { sweetness: number; acidity: number; body: number; intensity: number; fermentation: number } }
const logFixture = (userId: string, sweetness: number): CafeLog => ({ id:`log-${userId}`,userId,username:userId,userDisplayName:'Test',userAvatarUrl:null,coffeeId:'coffee-test',coffeeName:'Coffee test',roasterId:'roaster-test',roasterName:'Roaster test',method:'V60',brewedAt:'2026-07-14',activeBagId:null,blindTasting:false,coffeeDose:15,waterAmount:250,ratio:16.7,temperature:92,brewTimeSeconds:180,recipeText:'',tastingMode:'simple',overallRating:4,repurchase:true,sweetness,acidity:3,body:3,intensity:3,fermentation:1,flavorFamilies:['Frutal'],descriptors:['descriptor'],personalNotes:'',parentCafeLogId:null,rootCafeLogId:null,replicationType:null,experimentId:null,experimentOption:null,isPreferredRecipe:false,visibility:'public',status:'published' })

describe('reglas de negocio', () => {
  it('calcula ratio y protege entradas inválidas', () => { expect(calculateRatio(15,250)).toBe(16.7); expect(calculateRatio(0,250)).toBe(0) })
  it('normaliza búsqueda y genera keywords', () => { expect(normalizeText('  Café  ÁCIDO ')).toBe('cafe acido'); expect(searchKeywords('Café').includes('cafe')).toBe(true) })
  it('identifica una edición por tostador y mes', () => { expect(formatRoastMonth('2026-07')).toBe('julio/2026'); expect(coffeeEditionLabel({name:'27',roasterName:'We Are Four',roastMonth:'2026-07'})).toBe('27 · We Are Four · julio/2026') })
  it('calcula compatibilidad solo con un perfil sensorial proporcionado', () => { const result=compatibility({sweetness:4,acidity:4,body:3,intensity:3,fermentation:2,favoriteFamilies:['Frutal','Cítrico']},coffeeFixture); expect(result.score).toBeGreaterThan(60); expect(result.reason.length).toBeGreaterThan(10) })
  it('promedia primero por usuario', () => { const logs=[logFixture('a',2),logFixture('a',4),logFixture('b',5),logFixture('c',3),logFixture('d',4),logFixture('e',3),logFixture('f',4)]; const stats=aggregateCommunity(logs); expect(stats.preparations).toBe(7); expect(stats.users).toBe(6); expect(stats.reliable).toBe(true); expect(stats.sensory.sweetness).toBeGreaterThan(0) })
  it('calcula nivel y medallas sin puntos editables', () => { const result=gamification({uniqueCoffees:10,logs:12,methods:3,countries:5,naturalCoffees:3,washedCoffees:3,fermentedCoffees:0,appreciatedRecipes:1,communityContributions:1}); expect(result.level).toBe('Entusiasta'); expect(result.earnedBadges).toContain('Diez cafés'); expect(result.earnedBadges).toContain('Tres métodos') })
  it('valida username, recompra y rangos sensoriales', () => { expect(usernameSchema.safeParse('cafe_oty').success).toBe(true); expect(usernameSchema.safeParse('Café Malo').success).toBe(false); const base={coffeeId:'x',method:'V60',brewedAt:'2026-07-14',coffeeDose:15,waterAmount:250,temperature:92,brewTimeSeconds:180,overallRating:6,sweetness:3,acidity:3,body:3,intensity:3,fermentation:1,repurchase:false,recipeText:'',personalNotes:'',descriptors:[],flavorFamilies:[],visibility:'public'}; expect(cafeLogSchema.safeParse(base).success).toBe(false) })
  it('acepta solo miniaturas seguras y acotadas', () => { expect(isCoffeeImageDataUrl('data:image/webp;base64,AAAA')).toBe(true); expect(isCoffeeImageDataUrl('data:text/html;base64,AAAA')).toBe(false); expect(isCoffeeImageDataUrl(`data:image/webp;base64,${'A'.repeat(MAX_COFFEE_IMAGE_CHARS)}`)).toBe(false) })
})

describe('laboratorio de aprendizaje', () => {
  it('detecta la única variable modificada y describe el resultado sin afirmar causalidad', () => {
    const first = logFixture('a', 3), second = { ...first, id: 'second', temperature: 92, overallRating: 4.5, acidity: 2 }
    first.temperature = 94
    expect(changedVariables(first, second).map((item) => item.key)).toEqual(['temperature'])
    const comparison = comparePreparations(first, second)
    expect(comparison.changeText).toContain('temperatura')
    expect(comparison.resultText).toContain('Coincidió')
  })

  it('separa preferencias declaradas, observadas y exploración reciente', () => {
    const logs: CafeLog[] = Array.from({ length: 6 }, (_, index) => ({ ...logFixture(String(index), 4), flavorFamilies: [index > 2 ? 'Tropical' : 'Frutal'] as SensoryFamily[] }))
    const declared = { sweetness: 3, acidity: 4, body: 2, intensity: 3, fermentation: 1, methods: ['V60'], favoriteFamilies: ['Cítrico'] as SensoryFamily[] }
    const result = splitPreferences(declared, logs)
    expect(observedPalate(logs)?.sampleSize).toBe(6)
    expect(result.declared?.favoriteFamilies).toContain('Cítrico')
    expect(result.exploration).not.toBeNull()
  })

  it('calcula afinidad explicable y penaliza muestras pequeñas', () => {
    const left = [logFixture('a', 4)], right = [logFixture('b', 4)]
    const small = palateAffinity(left, right)
    const large = palateAffinity(Array.from({length:5},(_,i)=>({...left[0]!,id:`l${i}`})), Array.from({length:5},(_,i)=>({...right[0]!,id:`r${i}`})))
    expect(small.score).toBeLessThan(large.score)
    expect(small.confidence).toBe('Afinidad provisional')
  })

  it('agrega por persona, estima consenso y detecta polarización', () => {
    const ratings = [5, 4.8, 4.7, 2.5, 2.2, 4.6]
    const stats = aggregateCommunity(ratings.map((rating,index)=>({...logFixture(String(index),3),overallRating:rating,sweetness:index%2?2:4})))
    expect(stats.users).toBe(6)
    expect(stats.consensus.sweetness.level).toBe('Medio')
    expect(stats.polarization).not.toBeNull()
    expect(stats.confidence.reliable).toBe(true)
  })

  it('calcula replicabilidad exacta, variantes y éxito', () => {
    const root = logFixture('root',4), exact = {...logFixture('a',4),parentCafeLogId:root.id,rootCafeLogId:root.id,replicationType:'exact' as const}, variant = {...logFixture('b',4),parentCafeLogId:root.id,rootCafeLogId:root.id,replicationType:'adapted' as const,overallRating:3}
    expect(replicability(root.id,[root,exact,variant])).toEqual({total:2,exact:1,variants:1,successRate:50})
  })

  it('calcula rutas, medallas y resumen semanal desde actividad real', () => {
    const logs = [{...logFixture('a',4),blindTasting:true,createdAt:new Date()}]
    const coffee = { id:'coffee-test', process:'Natural', country:'Etiopía', name:'Bombe', roasterName:'Tostador' } as Coffee
    expect(routeProgress(logs,[coffee])).toMatchObject({completed:1,total:5})
    expect(earnedBadges(logs)[0]?.earned).toBe(true)
    expect(earnedBadges(logs)[1]?.earned).toBe(true)
    expect(weeklySummary(logs,[coffee]).best).toContain('Bombe')
  })

  it('genera un siguiente ajuste determinístico y normaliza descriptores', () => {
    const current = {...logFixture('a',3),id:'current',temperature:94,acidity:5}
    const suggestion = nextAdjustment([logFixture('prior',3),current],current)
    expect(suggestion.title).toContain('1–2 °C menos')
    expect(normalizeDescriptor('  Café   CÍTRICO ')).toBe('cafe citrico')
  })

  it('expone el tamaño de muestra en la confianza', () => {
    expect(sampleConfidence(2).reliable).toBe(false)
    expect(sampleConfidence(5).reliable).toBe(true)
    expect(sampleConfidence(12).label).toBe('Confianza alta')
  })
})
