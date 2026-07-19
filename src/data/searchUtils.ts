export function normalizeSearchText(text: string): string {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents / diacritics
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ''); // Strip all spaces, dashes, and special symbols
}

export function matchGrinder(
  query: string,
  item: { brand: string; model: string; aliases: string[] }
): boolean {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return true;

  const normalizedBrand = normalizeSearchText(item.brand);
  const normalizedModel = normalizeSearchText(item.model);
  const combined = normalizedBrand + normalizedModel;

  if (normalizedBrand.includes(normalizedQuery)) return true;
  if (normalizedModel.includes(normalizedQuery)) return true;
  if (combined.includes(normalizedQuery)) return true;

  return item.aliases.some((alias) => {
    const normalizedAlias = normalizeSearchText(alias);
    return normalizedAlias.includes(normalizedQuery) || normalizedQuery.includes(normalizedAlias);
  });
}
