import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { translations } from '@/lib/i18n'

describe('coffee photo import safety and i18n', () => {
  it('does not reference OPENAI_API_KEY from the client bundle entry points', async () => {
    const files = [
      'src/features/coffee-photo-import/CoffeePhotoImport.tsx',
      'src/features/coffee-photo-import/service.ts',
      'src/firebase/client.ts',
    ]
    const source = (await Promise.all(files.map((file) => readFile(file, 'utf8')))).join('\n')
    expect(source).not.toContain('OPENAI_API_KEY')
    expect(source).not.toContain('sk-proj-')
  })

  it('routes the browser through temporary Storage and the Firebase Callable', async () => {
    const service = await readFile('src/features/coffee-photo-import/service.ts', 'utf8')
    const firebaseConfig = JSON.parse(await readFile('firebase.json', 'utf8')) as Record<string, unknown>

    expect(service).toContain("httpsCallable")
    expect(service).toContain("'analyzeCoffeePhoto'")
    expect(service).toContain('uploadBytes')
    expect(service).toContain('deleteObject')
    expect(service).not.toContain('workers.dev')
    expect(service).not.toContain('fetch(')
    expect(firebaseConfig).toHaveProperty('functions')
    expect(firebaseConfig).toHaveProperty('storage.rules', 'storage.rules')
  })

  it('includes the new UI keys in ES, EN, and Brew++', () => {
    for (const language of ['es', 'en', 'brewpp'] as const) {
      expect(translations[language].coffeePhotoImport.addFromPhoto).toBeTruthy()
      expect(translations[language].coffeePhotoImport.poweredBy).toContain('GPT-5.6 Luna')
      expect(translations[language].coffeePhotoImport.saveWithoutImage).toBeTruthy()
    }
  })
})
