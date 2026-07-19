interface WakeLockSentinelLike { release(): Promise<void>; released?: boolean; addEventListener?(type: string, listener: () => void): void }
type NavigatorWithWakeLock = Navigator & { wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinelLike> } }

export class BrewWakeLockService {
  private sentinel?: WakeLockSentinelLike
  private active = false
  private visibilityListener = () => { if (this.active && document.visibilityState === 'visible') void this.request() }
  isSupported() { return typeof navigator !== 'undefined' && !!(navigator as NavigatorWithWakeLock).wakeLock }
  async request() {
    this.active = true
    if (!this.isSupported() || document.visibilityState !== 'visible') return false
    try {
      if (!this.sentinel || this.sentinel.released) this.sentinel = await (navigator as NavigatorWithWakeLock).wakeLock!.request('screen')
      document.removeEventListener('visibilitychange', this.visibilityListener)
      document.addEventListener('visibilitychange', this.visibilityListener)
      return true
    } catch { return false }
  }
  async release() {
    this.active = false
    document.removeEventListener('visibilitychange', this.visibilityListener)
    try { await this.sentinel?.release() } catch { /* Best effort. */ }
    this.sentinel = undefined
  }
}
