import { describe, it, expect } from 'vitest'
import { recipeToShareCardData } from './recipeAdapter'
import type { Recipe, RecipeVersion, Coffee } from '@/types'

describe('recipeAdapter', () => {
  it('should map Recipe and Version to ShareCardData correctly', () => {
    const recipe: Recipe = {
      id: 'recipe-1',
      authorId: 'user-1',
      title: 'Ultimate V60',
      description: 'A clean and bright cup.',
      objective: 'Maximize floral notes.',
      method: 'V60',
      coffeeId: 'coffee-1',
      currentVersionId: 'version-1',
      rootRecipeId: 'recipe-1',
      visibility: 'public',
      status: 'experimental',
      schemaVersion: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const version: RecipeVersion = {
      id: 'version-1',
      recipeId: 'recipe-1',
      versionNumber: 1,
      versionLabel: '1',
      parameters: {
        method: 'V60',
        coffeeDoseGrams: 15,
        waterInputGrams: 250,
        waterTemperatureC: 94,
        brewTimeSeconds: 150,
        grindSettingRaw: 'Medium-Fine',
        filterModel: 'Paper',
        ratioWaterPerCoffee: 16.7,
      },
      coffeeDoseGrams: 15,
      totalWaterGrams: 250,
      targetTemperatureC: 94,
      targetTotalTimeSeconds: 150,
      ratioWaterPerCoffee: 16.7,
      steps: [
        {
          id: 'step-1',
          order: 1,
          title: 'Bloom',
          instruction: 'Pour 50g water',
          type: 'pour',
          targetEndMassGrams: 50,
          targetDurationSeconds: 10,
        },
      ],
      changeSummary: 'Primera versión.',
      createdByUserId: 'user-1',
      schemaVersion: 2,
      createdAt: new Date(),
    }

    const coffee: Coffee = {
      id: 'coffee-1',
      createdByUid: 'user-1',
      name: 'Ethiopia Yirgacheffe',
      nameNormalized: 'ethiopia yirgacheffe',
      roasterId: 'onyx',
      roasterName: 'Onyx Coffee Lab',
      country: 'Ethiopia',
      process: 'Washed',
      varieties: ['Heirloom'],
      roastLevel: 'Light',
      description: '',
      createdAt: new Date(),
      roasterFlavorNotes: ['Jasmine', 'Lemon'],
      availabilityStatus: 'available',
      verificationStatus: 'community',
      searchKeywords: ['ethiopia', 'yirgacheffe'],
      updatedAt: new Date(),
    }

    const data = recipeToShareCardData(recipe, version, coffee)
    expect(data.contentType).toBe('recipe_version')
    expect(data.recipeId).toBe('recipe-1')
    expect(data.title).toBe('Ultimate V60')

    expect(data.method).toBe('V60')
    expect(data.coffee?.name).toBe('Ethiopia Yirgacheffe')
    expect(data.coffee?.roaster).toBe('Onyx Coffee Lab')
    expect(data.parameters?.doseG).toBe(15)
    expect(data.parameters?.waterG).toBe(250)
    expect(data.parameters?.ratio).toBe('1:16.7')
    expect(data.parameters?.temperatureC).toBe(94)
    expect(data.parameters?.brewTime).toBe('2:30')
    expect(data.parameters?.grind).toBe('Medium-Fine')
    expect(data.equipment?.filter).toBe('Paper')
    expect(data.publicUrl).toBe('https://brewitagain.web.app/recetas/recipe-1')
  })
})
