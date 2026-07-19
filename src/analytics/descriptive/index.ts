export interface DescriptiveSummary {
  count: number
  mean: number | null
  median: number | null
  min: number | null
  max: number | null
  range: number | null
  q1: number | null
  q3: number | null
  iqr: number | null
  mad: number | null
}

export function finiteValues(values: Array<number | null | undefined>) {
  return values.filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
}

export function mean(values: Array<number | null | undefined>) {
  const sample = finiteValues(values)
  return sample.length ? sample.reduce((sum, value) => sum + value, 0) / sample.length : null
}

// Cuantil lineal inclusivo (equivalente al método R-7).
export function quantile(values: Array<number | null | undefined>, probability: number) {
  const sample = finiteValues(values).sort((a, b) => a - b)
  if (!sample.length || probability < 0 || probability > 1) return null
  if (sample.length === 1) return sample[0]!
  const position = (sample.length - 1) * probability
  const lower = Math.floor(position),
    upper = Math.ceil(position)
  return sample[lower]! + (sample[upper]! - sample[lower]!) * (position - lower)
}

export function median(values: Array<number | null | undefined>) {
  return quantile(values, 0.5)
}

export function quartiles(values: Array<number | null | undefined>) {
  return { q1: quantile(values, 0.25), q2: median(values), q3: quantile(values, 0.75) }
}

export function interquartileRange(values: Array<number | null | undefined>) {
  const { q1, q3 } = quartiles(values)
  return q1 === null || q3 === null ? null : q3 - q1
}

export function medianAbsoluteDeviation(values: Array<number | null | undefined>) {
  const sample = finiteValues(values),
    center = median(sample)
  return center === null ? null : median(sample.map((value) => Math.abs(value - center)))
}

export function distribution(values: Array<number | null | undefined>) {
  const counts = new Map<number, number>()
  finiteValues(values).forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1))
  return [...counts.entries()]
    .sort(([left], [right]) => left - right)
    .map(([value, count]) => ({ value, count }))
}

export function summarize(values: Array<number | null | undefined>): DescriptiveSummary {
  const sample = finiteValues(values),
    q = quartiles(sample)
  if (!sample.length)
    return {
      count: 0,
      mean: null,
      median: null,
      min: null,
      max: null,
      range: null,
      q1: null,
      q3: null,
      iqr: null,
      mad: null,
    }
  const min = Math.min(...sample),
    max = Math.max(...sample)
  return {
    count: sample.length,
    mean: mean(sample),
    median: q.q2,
    min,
    max,
    range: max - min,
    q1: q.q1,
    q3: q.q3,
    iqr: interquartileRange(sample),
    mad: medianAbsoluteDeviation(sample),
  }
}

export function percentage(count: number, total: number) {
  return total > 0 && count >= 0 ? (count / total) * 100 : null
}
