export function calculateRatio(coffeeDoseGrams?: number, waterInputGrams?: number) {
  if (!coffeeDoseGrams || !waterInputGrams || coffeeDoseGrams <= 0 || waterInputGrams <= 0) return null
  return Number((waterInputGrams / coffeeDoseGrams).toFixed(2))
}

export function calculateExtractionYield(
  beverageOutputGrams?: number,
  beverageTdsPercent?: number,
  coffeeDoseGrams?: number,
) {
  if (
    !beverageOutputGrams ||
    beverageTdsPercent === undefined ||
    !coffeeDoseGrams ||
    beverageOutputGrams <= 0 ||
    beverageTdsPercent < 0 ||
    coffeeDoseGrams <= 0
  )
    return null
  return Number(((beverageOutputGrams * beverageTdsPercent) / coffeeDoseGrams).toFixed(2))
}
