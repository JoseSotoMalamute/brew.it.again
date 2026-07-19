import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Page } from '@/components/layout/Page'
import { Input } from '@/components/ui/field'
import { systemRecipes } from '@/data/systemRecipes'
import { RecipeCard } from '@/features/recipes/RecipeCard'
import type { BrewMethod, Recipe, SystemRecipe } from '@/types'

const methodLabels: Record<BrewMethod, string> = {
  v60: 'V60',
  chemex: 'Chemex',
  kalita_wave: 'Kalita Wave',
  aeropress: 'AeroPress',
  french_press: 'Prensa francesa',
  origami: 'Origami',
  orea: 'OREA',
  hario_switch: 'Hario Switch',
  clever_dripper: 'Clever Dripper',
}

const toRecipeCardModel = (recipe: SystemRecipe): Recipe => ({
  id: recipe.id,
  coffeeId: 'system',
  method: methodLabels[recipe.method],
  authorId: 'system',
  title: recipe.title,
  objective: recipe.sensoryProfile.join(', ') || recipe.shortDescription,
  description: recipe.shortDescription,
  rootRecipeId: recipe.id,
  visibility: 'public',
  status: 'stable',
  schemaVersion: recipe.schemaVersion,
})

export function SystemRecipesLibraryPage() {
  const [search, setSearch] = useState('')
  const [method, setMethod] = useState('')

  const filtered = useMemo(() => {
    return systemRecipes.filter((item) => {
      const text = `${item.title} ${item.shortDescription} ${item.sensoryProfile.join(' ')} ${methodLabels[item.method]} ${item.sourceAuthor || item.sourceName}`.toLowerCase()
      return (
        (!method || item.method === method) &&
        (!search || text.includes(search.toLowerCase()))
      )
    })
  }, [method, search])

  const methods = [...new Set(systemRecipes.map((item) => item.method))]

  return (
    <Page
      eyebrow="Biblioteca oficial"
      title="Recetas clásicas"
      description="Descubre 50 recetas probadas de campeones y expertos, estandarizadas para que puedas reproducirlas o usarlas como base de tu propia versión."
    >
      <div className="grid gap-3 rounded-2xl border border-espresso/10 bg-warm p-4 md:grid-cols-[1fr_12rem]">
        <label className="relative">
          <Search className="absolute left-4 top-3.5 text-soft" size={18} />
          <Input
            className="pl-11"
            type="search"
            placeholder="Buscar por nombre, autor, método..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <select
          aria-label="Método"
          className="min-h-11 rounded-xl border border-espresso/15 bg-white px-4"
          value={method}
          onChange={(event) => setMethod(event.target.value)}
        >
          <option value="">Todos los métodos</option>
          {methods.map((item) => (
            <option key={item} value={item}>
              {methodLabels[item]}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={toRecipeCardModel(recipe)}
              matchLabel={`${recipe.doseG} g café · ${recipe.totalWaterG} g agua · 1:${recipe.ratio.toFixed(1)}`}
              action={{ label: 'Elegir y ajustar', to: `/recetas/sistema/${recipe.id}/adaptar` }}
            />
          ))}
        </div>
        {!filtered.length && (
          <p className="mt-10 rounded-2xl border border-dashed p-8 text-center text-soft">
            No encontramos recetas con estos filtros.
          </p>
        )}
      </div>
    </Page>
  )
}
