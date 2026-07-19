// Simple pseudo-random number generator based on a seed string
export class Random {
  private state: number

  constructor(seed: string) {
    this.state = this.hashString(seed)
  }

  private hashString(str: string): number {
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = (hash << 5) - hash + char
      hash = hash & hash // Convert to 32bit integer
    }
    return Math.abs(hash)
  }

  // Returns a float between 0 and 1
  next(): number {
    this.state = (this.state * 9301 + 49297) % 233280
    return this.state / 233280
  }

  // Returns an integer between min and max (inclusive)
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min
  }

  // Returns a random item from an array
  choice<T>(array: T[]): T {
    if (!array.length) throw new Error('Random.choice requires at least one item.')
    return array[this.nextInt(0, array.length - 1)]!
  }
}
