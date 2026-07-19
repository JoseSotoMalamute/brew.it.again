import { describe, it, expect } from 'vitest'
import { generateCaption } from './captionService'
import type { ShareCardData } from '../types'

describe('captionService', () => {
  const baseData: ShareCardData = {
    contentType: 'recipe',
    title: 'Ultimate V60',
    method: 'V60',
    coffee: {
      name: 'Geisha Hacienda La Esmeralda',
      roaster: 'Panama Coffee',
    },
    publicUrl: 'https://brewitagain.web.app/recetas/recipe-1',
  }

  it('should generate caption correctly', () => {
    const caption = generateCaption(baseData)
    expect(caption).toContain('Ultimate V60')

    expect(caption).toContain('#BrewItAgain')
    expect(caption).toContain('https://brewitagain.web.app/recetas/recipe-1')
  })



  it('should handle missing coffee gracefully', () => {
    const data: ShareCardData = {
      contentType: 'recipe',
      title: 'Ultimate V60',
      method: 'V60',
    }
    const caption = generateCaption(data)
    expect(caption).toContain('Ultimate V60')
    expect(caption).not.toContain('☕️ ')
  })
})
