import { describe, expect, it } from 'vitest'
import { normalizePurchaseUrl, safePurchaseUrl } from '@/lib/validation'

describe('enlace público de compra', () => {
  it('normaliza enlaces HTTPS y permite omitirlos', () => {
    expect(normalizePurchaseUrl('  https://tienda.cl/cafe?origen=colombia  ')).toBe('https://tienda.cl/cafe?origen=colombia')
    expect(normalizePurchaseUrl('')).toBeNull()
  })

  it('rechaza protocolos inseguros y credenciales embebidas', () => {
    expect(() => normalizePurchaseUrl('http://tienda.cl/cafe')).toThrow('https://')
    expect(() => normalizePurchaseUrl('javascript:alert(1)')).toThrow('https://')
    expect(() => normalizePurchaseUrl('https://usuario:clave@tienda.cl/cafe')).toThrow('https://')
    expect(safePurchaseUrl('no-es-un-link')).toBeNull()
  })
})
