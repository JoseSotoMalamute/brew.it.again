import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(resolve(process.cwd(), path))

describe('CafeLog PWA', () => {
  it('declares a stable standalone manifest', () => {
    const manifest = JSON.parse(read('public/manifest.webmanifest').toString())
    expect(manifest).toMatchObject({
      id: '/',
      short_name: 'brew.it.again()',
      start_url: '/inicio?source=pwa',
      scope: '/',
      display: 'standalone',
      theme_color: '#45654B',
    })
    expect(manifest.icons).toEqual(expect.arrayContaining([
      expect.objectContaining({ src: '/icons/cafelog-icon-192.png', sizes: '192x192' }),
      expect.objectContaining({ src: '/icons/cafelog-icon-512.png', sizes: '512x512' }),
    ]))
  })

  it.each([
    ['public/icons/cafelog-icon-192.png', 192],
    ['public/icons/cafelog-icon-512.png', 512],
    ['public/icons/apple-touch-icon.png', 180],
    ['public/icons/favicon-32.png', 32],
  ])('%s has its declared square dimensions', (path, size) => {
    const png = read(path)
    expect(png.subarray(1, 4).toString()).toBe('PNG')
    expect(png.readUInt32BE(16)).toBe(size)
    expect(png.readUInt32BE(20)).toBe(size)
  })

  it('links the manifest, app icons and theme color', () => {
    const html = read('index.html').toString()
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"')
    expect(html).toContain('rel="apple-touch-icon"')
    expect(html).toContain('name="theme-color" content="#45654B"')
    expect(read('public/sw.js').toString()).toContain("self.addEventListener('fetch'")
  })

  it('keeps SPA documents fresh while hashing static assets', () => {
    const config = JSON.parse(read('firebase.json').toString())
    for (const site of (Array.isArray(config.hosting) ? config.hosting : [config.hosting]).filter((s: any) => s.public)) {
      expect(site.headers).toEqual(expect.arrayContaining([
        expect.objectContaining({ source: '/assets/**', headers: expect.arrayContaining([expect.objectContaining({ value: 'public,max-age=31536000,immutable' })]) }),
        expect.objectContaining({ source: '!/@(assets)/**', headers: expect.arrayContaining([expect.objectContaining({ value: 'no-cache' })]) }),
      ]))
    }
    const worker = read('public/sw.js').toString()
    expect(worker).toContain("url.pathname === '/manifest.webmanifest'")
    expect(worker).toContain("url.pathname.startsWith('/icons/')")
  })
})
