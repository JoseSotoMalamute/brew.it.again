import { Search } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/field'
import { classifyCoffeeMatch, matchesRecipeObjective, type RecipeObjectiveFilter } from '@/features/recipes'
import { RecipeCard } from '@/features/recipes/RecipeCard'
import {
  listOwnRecipesForCoffee,
  listPublicRecipesByMethod,
  listRecipes,
} from '@/features/recipes/repository'
import { listCoffees } from '@/services/data'
import type { Coffee, Recipe } from '@/types'

const objectiveOptions: Array<{ value: RecipeObjectiveFilter; label: string }> = [
  { value: '', label: 'Cualquier resultado' },
  { value: 'sweetness', label: 'Más dulzor' },
  { value: 'acidity', label: 'Acidez más viva' },
  { value: 'clarity', label: 'Más claridad' },
  { value: 'body', label: 'Más cuerpo' },
  { value: 'balance', label: 'Más balance' },
  { value: 'fruit', label: 'Perfil frutal' },
]
const brewMethods = [
  'V60',
  'AeroPress',
  'Chemex',
  'Prensa francesa',
  'Espresso',
  'Moka',
  'Kalita',
  'Clever',
  'Cold brew',
  'Otro',
]

export function RecipesExplorePage() {
  const { user } = useAuth()
  const [params] = useSearchParams(),
    coffeeId = params.get('coffee') || '',
    lotId = params.get('lot') || '',
    bagId = params.get('bag') || ''
  const [search, setSearch] = useState(''),
    [method, setMethod] = useState(''),
    [objective, setObjective] = useState<RecipeObjectiveFilter>('')
  const { data: coffees = [] } = useQuery({ queryKey: ['coffees'], queryFn: listCoffees, staleTime: 300_000 })
  const selected = coffees.find((item) => item.id === coffeeId)
  const { data: own = [] } = useQuery({
    queryKey: ['recipes', 'explore', 'own', user?.uid, coffeeId],
    queryFn: () =>
      coffeeId
        ? listOwnRecipesForCoffee(user!.uid, coffeeId, 40)
        : listRecipes({ authorId: user!.uid, take: 40 }),
    enabled: !!user,
    staleTime: 60_000,
  })
  const { data: exactLot = [] } = useQuery({
    queryKey: ['recipes', 'lot', lotId],
    queryFn: () => listRecipes({ coffeeLotId: lotId, visibility: 'public', take: 40 }),
    enabled: !!lotId,
    staleTime: 60_000,
  })
  const { data: coffeeRecipes = [] } = useQuery({
    queryKey: ['recipes', 'coffee', coffeeId],
    queryFn: () => listRecipes({ coffeeId, visibility: 'public', take: 40 }),
    enabled: !!coffeeId,
    staleTime: 60_000,
  })
  const { data: community = [] } = useQuery({
    queryKey: ['recipes', 'community'],
    queryFn: () => listRecipes({ visibility: 'public', take: 40 }),
    staleTime: 60_000,
  })
  const { data: communityByMethod = [] } = useQuery({
    queryKey: ['recipes', 'community', 'method', method],
    queryFn: () => listPublicRecipesByMethod(method, 40),
    enabled: !!method,
    staleTime: 60_000,
  })
  const all = useMemo(
    () => [
      ...new Map(
        [...own, ...exactLot, ...coffeeRecipes, ...communityByMethod, ...community].map((item) => [
          item.id,
          item,
        ]),
      ).values(),
    ],
    [own, exactLot, coffeeRecipes, communityByMethod, community],
  )
  const filtered = useMemo(
    () =>
      all.filter((item) => {
        const text = `${item.title} ${item.objective} ${item.description || ''} ${item.method}`.toLowerCase()
        return (
          (!method || item.method === method) &&
          matchesRecipeObjective(item, objective) &&
          (!search || text.includes(search.toLowerCase()))
        )
      }),
    [all, method, objective, search],
  )
  const methods = [...new Set([...brewMethods, ...all.map((item) => item.method)])]
  const belongsToContext = (item: Recipe) =>
    !coffeeId || item.coffeeId === coffeeId || (!!lotId && item.coffeeLotId === lotId)
  const ownMatches = filtered.filter((item) => item.authorId === user?.uid && belongsToContext(item))
  const coffeeMatches = coffeeId
    ? filtered.filter((item) => item.authorId !== user?.uid && belongsToContext(item))
    : []
  const communityMatches = filtered.filter(
    (item) =>
      item.visibility === 'public' && item.authorId !== user?.uid && (!coffeeId || !belongsToContext(item)),
  )
  const actionSuffix = coffeeId
    ? `?coffee=${coffeeId}${bagId ? `&bag=${bagId}` : ''}${lotId ? `&lot=${lotId}` : ''}`
    : ''

  return (
    <Page
      eyebrow="Recetario abierto"
      title="Explorar recetas"
      description="Primero tus recetas, luego las creadas para este café y finalmente ideas de la comunidad por método y resultado en taza."
    >
      <div className="mb-8 rounded-2xl bg-caramel/10 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-xl text-espresso">Biblioteca Oficial</h3>
          <p className="mt-1 text-sm text-soft">
            Explora 50 recetas clásicas de campeones y expertos, verificadas y estandarizadas.
          </p>
        </div>
        <Link to="/recetas/sistema" className={buttonVariants({ variant: 'accent' })}>
          Ver clásicos
        </Link>
      </div>
      <div className="grid gap-3 rounded-2xl border border-espresso/10 bg-warm p-4 md:grid-cols-[1fr_12rem_12rem]">
        <label className="relative">
          <Search className="absolute left-4 top-3.5 text-soft" size={18} />
          <Input
            className="pl-11"
            type="search"
            placeholder="Receta u objetivo"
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
            <option key={item}>{item}</option>
          ))}
        </select>
        <select
          aria-label="Resultado buscado"
          className="min-h-11 rounded-xl border border-espresso/15 bg-white px-4"
          value={objective}
          onChange={(event) => setObjective(event.target.value as RecipeObjectiveFilter)}
        >
          {objectiveOptions.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
      {selected && (
        <p className="mt-5 text-sm text-soft">
          Adaptando ideas para{' '}
          <strong className="text-espresso">
            {selected.name} · {selected.roasterName}
          </strong>
          . Una receta comunitaria se guardará como derivada; la original no cambiará.
        </p>
      )}
      {!!ownMatches.length && (
        <RecipeSection
          title="Tus recetas"
          description="Incluye borradores y experimentales para que puedas retomarlos sin perderlos."
          recipes={ownMatches}
          coffees={coffees}
          selected={selected}
          lotId={lotId}
          actionSuffix={actionSuffix}
        />
      )}
      {!!coffeeMatches.length && (
        <RecipeSection
          title="Creadas para este café"
          description="Coincidencias directas de lote o café, separadas de las sugerencias generales."
          recipes={coffeeMatches}
          coffees={coffees}
          selected={selected}
          lotId={lotId}
          actionSuffix={actionSuffix}
        />
      )}
      {!!communityMatches.length && (
        <RecipeSection
          title="Ideas de la comunidad"
          description="Recetas públicas del método y resultado sensorial que elegiste; puedes convertir cualquiera en una versión personal."
          recipes={communityMatches}
          coffees={coffees}
          selected={selected}
          lotId={lotId}
          actionSuffix={actionSuffix}
        />
      )}
      {!ownMatches.length && !coffeeMatches.length && !communityMatches.length && (
        <p className="mt-10 rounded-2xl border border-dashed p-8 text-center text-soft">
          No encontramos recetas con estos filtros. Prueba otro método o resultado.
        </p>
      )}
    </Page>
  )
}

function RecipeSection({
  title,
  description,
  recipes,
  coffees,
  selected,
  lotId,
  actionSuffix,
}: {
  title: string
  description: string
  recipes: Recipe[]
  coffees: Coffee[]
  selected?: Coffee
  lotId: string
  actionSuffix: string
}) {
  return (
    <section className="mt-8">
      <div>
        <h2 className="font-display text-2xl text-espresso">{title}</h2>
        <p className="mt-1 text-sm text-soft">{description}</p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {recipes.map((recipe) => (
          <RecipeCard
            key={recipe.id}
            recipe={recipe}
            coffeeName={coffees.find((item) => item.id === recipe.coffeeId)?.name}
            matchLabel={
              selected
                ? recipe.coffeeLotId === lotId && lotId
                  ? 'Creada específicamente para este lote.'
                  : classifyCoffeeMatch(recipe, selected).label
                : undefined
            }
            action={{ label: 'Elegir y ajustar', to: `/recetas/${recipe.id}/adaptar${actionSuffix}` }}
          />
        ))}
      </div>
    </section>
  )
}
