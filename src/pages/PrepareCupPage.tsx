import { ArrowRight, Coffee, Compass, PencilRuler, ShieldCheck } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { RecipeCard } from '@/features/recipes/RecipeCard'
import { listOwnRecipes, listRecipes } from '@/features/recipes/repository'
import { listActiveBags, listCoffees } from '@/services/data'

export function PrepareCupPage() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const { data: bags = [] } = useQuery({
    queryKey: ['active-bags', user?.uid],
    queryFn: () => listActiveBags(user!.uid),
    enabled: !!user,
    staleTime: 30_000,
  })
  const { data: coffees = [] } = useQuery({ queryKey: ['coffees'], queryFn: listCoffees, staleTime: 300_000 })
  const [bagId, setBagId] = useState(() => params.get('bag') || ''),
    [coffeeId, setCoffeeId] = useState(''),
    [intent, setIntent] = useState<'safe' | 'explore' | 'create' | ''>(() =>
      params.get('bag') ? 'safe' : '',
    )
  const bag = bags.find((item) => item.id === bagId),
    selectedCoffeeId = bag?.coffeeId || coffeeId
  const coffee = coffees.find((item) => item.id === selectedCoffeeId)
  const { data: ownRecipes = [] } = useQuery({
    queryKey: ['recipes', 'prepare', 'own', user?.uid],
    queryFn: () => listOwnRecipes(user!.uid, 40),
    enabled: !!user,
  })
  const { data: publicRecipes = [] } = useQuery({
    queryKey: ['recipes', 'prepare', 'public', selectedCoffeeId],
    queryFn: () => listRecipes({ coffeeId: selectedCoffeeId, visibility: 'public', take: 40 }),
    enabled: !!selectedCoffeeId,
  })
  const ordered = [
    ...new Map([...ownRecipes, ...publicRecipes].map((item) => [item.id, item])).values(),
  ].sort((a, b) => {
    const preferredDifference =
      Number(b.id === bag?.preferredRecipeId) - Number(a.id === bag?.preferredRecipeId)
    if (preferredDifference) return preferredDifference
    const ownDifference = Number(b.authorId === user?.uid) - Number(a.authorId === user?.uid)
    if (ownDifference) return ownDifference
    const updatedAt = (item: typeof a) => {
      const value = item.updatedAt as unknown as { toMillis?: () => number; toDate?: () => Date }
      return (
        (value?.toMillis?.() ?? value?.toDate?.().getTime() ?? new Date(String(item.updatedAt)).getTime()) ||
        0
      )
    }
    const recencyDifference = updatedAt(b) - updatedAt(a)
    if (recencyDifference) return recencyDifference
    return Number(b.status === 'stable') - Number(a.status === 'stable')
  })
  return (
    <Page
      eyebrow="Preparar una taza"
      title="¿Qué estás preparando hoy?"
      description="Elige tu café y luego decide si quieres repetir, explorar o construir una receta."
    >
      <section className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <label className="grid gap-2 text-sm font-bold">
            Una bolsa activa
            <select
              aria-label="Bolsa activa"
              className="min-h-12 rounded-xl border border-espresso/15 bg-white px-4"
              value={bagId}
              onChange={(event) => {
                setBagId(event.target.value)
                if (event.target.value) setCoffeeId('')
                if (event.target.value) setIntent('safe')
              }}
            >
              <option value="">Selecciona una bolsa</option>
              {bags.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.coffeeName} · {item.roasterName}
                </option>
              ))}
            </select>
          </label>
        </Card>
        <Card className="p-5">
          <label className="grid gap-2 text-sm font-bold">
            Otro café del inventario o catálogo
            <select
              aria-label="Café"
              className="min-h-12 rounded-xl border border-espresso/15 bg-white px-4"
              value={coffeeId}
              onChange={(event) => {
                setCoffeeId(event.target.value)
                if (event.target.value) setBagId('')
                if (event.target.value) setIntent('safe')
              }}
            >
              <option value="">Selecciona un café</option>
              {coffees.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.roasterName}
                </option>
              ))}
            </select>
          </label>
          <Link
            className="mt-3 inline-flex text-sm font-bold text-caramel"
            to="/mis-cafes?new=1&next=preparar"
          >
            Crear un café nuevo
          </Link>
        </Card>
      </section>
      {selectedCoffeeId && (
        <section className="mt-8">
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">
            {coffee?.name || bag?.coffeeName}
          </p>
          <h2 className="mt-2 font-display text-3xl text-espresso">¿Qué quieres hacer?</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <Intent
              icon={ShieldCheck}
              title="Elegir receta"
              text="Ver las mías y las que coinciden con este café."
              active={intent === 'safe'}
              onClick={() => setIntent('safe')}
            />
            <Intent
              icon={Compass}
              title="Buscar ideas"
              text="Explorar comunidad por método y resultado."
              active={intent === 'explore'}
              onClick={() => setIntent('explore')}
            />
            <Intent
              icon={PencilRuler}
              title="Crear receta"
              text="Construir una nueva desde cero o una plantilla."
              active={intent === 'create'}
              onClick={() => setIntent('create')}
            />
          </div>
        </section>
      )}
      {intent === 'safe' && (
        <section className="mt-8">
          <h2 className="font-display text-2xl text-espresso">
            Tus recetas y las que ya funcionan con este café
          </h2>
          <p className="mt-2 text-sm text-soft">
            También verás tus borradores y recetas experimentales; su estado siempre queda visible.
          </p>
          {ordered.length ? (
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {ordered.map((recipe) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  coffeeName={coffee?.name || bag?.coffeeName}
                  action={{
                    label: 'Elegir y ajustar',
                    to: `/recetas/${recipe.id}/adaptar?coffee=${selectedCoffeeId}${bagId ? `&bag=${bagId}` : ''}${bag?.coffeeLotId ? `&lot=${bag.coffeeLotId}` : ''}`,
                  }}
                />
              ))}
            </div>
          ) : (
            <EmptyCreate coffeeId={selectedCoffeeId} bagId={bagId} />
          )}
        </section>
      )}
      {intent === 'explore' && (
        <Card className="mt-8 p-6">
          <h2 className="font-display text-2xl text-espresso">
            Explora con el nivel de coincidencia siempre visible
          </h2>
          <p className="mt-2 text-sm text-soft">
            Primero consultaremos el lote, luego este café y solo después ediciones relacionadas.
          </p>
          <Link
            className={`${buttonVariants({ variant: 'accent' })} mt-5`}
            to={`/recetas/explorar?coffee=${selectedCoffeeId}${bagId ? `&bag=${bagId}` : ''}${bag?.coffeeLotId ? `&lot=${bag.coffeeLotId}` : ''}`}
          >
            Ver recetas <ArrowRight size={16} />
          </Link>
        </Card>
      )}
      {intent === 'create' && (
        <Card className="mt-8 p-6">
          <h2 className="font-display text-2xl text-espresso">Construye una receta propia</h2>
          <p className="mt-2 text-sm text-soft">
            Empieza desde cero, una plantilla o una receta existente. Cada preparación seguirá siendo un
            intento, no una versión.
          </p>
          <Link
            className={`${buttonVariants({ variant: 'accent' })} mt-5`}
            to={`/recetas/nueva?coffee=${selectedCoffeeId}${bagId ? `&bag=${bagId}` : ''}`}
          >
            Abrir constructor <ArrowRight size={16} />
          </Link>
        </Card>
      )}
    </Page>
  )
}
function Intent({
  icon: Icon,
  title,
  text,
  active,
  onClick,
}: {
  icon: typeof Coffee
  title: string
  text: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-36 rounded-2xl border p-5 text-left transition ${active ? 'border-caramel bg-caramel/10' : 'border-espresso/10 bg-warm hover:border-caramel/40'}`}
    >
      <Icon className="text-caramel" />
      <strong className="mt-4 block text-lg text-espresso">{title}</strong>
      <span className="mt-1 block text-sm text-soft">{text}</span>
    </button>
  )
}
function EmptyCreate({ coffeeId, bagId }: { coffeeId: string; bagId: string }) {
  return (
    <Card className="mt-4 p-6 text-center">
      <Coffee className="mx-auto text-caramel" />
      <p className="mt-3 text-sm text-soft">Aún no hay una receta vinculada a este café.</p>
      <Link
        className="mt-3 inline-flex font-bold text-caramel"
        to={`/recetas/nueva?coffee=${coffeeId}${bagId ? `&bag=${bagId}` : ''}`}
      >
        Crear la primera receta
      </Link>
    </Card>
  )
}
