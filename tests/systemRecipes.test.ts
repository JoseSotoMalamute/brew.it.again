import { describe, expect, it } from 'vitest'
import { systemRecipes, validateSystemRecipes } from '../src/data/systemRecipes'

describe('System Recipes', () => {
  it('contains exactly 50 recipes', () => {
    expect(systemRecipes.length).toBe(50)
  })

  it('validates against the schema without throwing', () => {
    expect(() => validateSystemRecipes(systemRecipes)).not.toThrow()
  })

  it('has immutable properties set correctly', () => {
    for (const recipe of systemRecipes) {
      expect(recipe.isSystemRecipe).toBe(true)
      expect(recipe.isEditable).toBe(false)
      expect(recipe.isPublished).toBe(true)
      expect(recipe.method).toBeTruthy()
      expect(['verified', 'normalized']).toContain(recipe.verificationStatus)
      expect(recipe.grindDescription).toBeTruthy()
      expect(recipe.filterType).toBeTruthy()
      expect(recipe.filterCount).toBeGreaterThanOrEqual(0)
      expect(recipe.servings).toBeGreaterThan(0)
      expect(recipe.recommendedRoastLevels.length).toBeGreaterThan(0)
      expect(recipe.steps).toBeDefined()
      expect(recipe.steps.length).toBeGreaterThan(0)
    }
  })

  it('calculates water correctly from steps', () => {
    for (const recipe of systemRecipes) {
      const calcTotal = recipe.brewWaterG + (recipe.bypassWaterG || 0) + (recipe.roomTemperatureWaterG || 0) + (recipe.iceG || 0)
      expect(recipe.totalWaterG).toBeCloseTo(calcTotal, 0)
    }
  })

  it('has unique IDs', () => {
    const ids = new Set(systemRecipes.map((r) => r.id))
    expect(ids.size).toBe(systemRecipes.length)
  })

  it('does not contain contaminated prompt text or excessive steps', () => {
    const forbiddenTerms = [
      'criterio',
      'criterios de aceptación',
      'prompt',
      'implement',
      'trunc',
      'code',
      'match /'
    ]

    for (const recipe of systemRecipes) {
      expect(recipe.steps.length).toBeLessThanOrEqual(20)
      for (const step of recipe.steps) {
        expect(step.instruction.length).toBeLessThanOrEqual(300)

        const lowerInstr = step.instruction.toLowerCase()
        for (const term of forbiddenTerms) {
          expect(lowerInstr).not.toContain(term)
        }
      }
    }
  })
})
