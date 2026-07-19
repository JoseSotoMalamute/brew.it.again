import { ArrowRight, Check, FlaskConical, Plus } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/field'
import { comparePreparations } from '@/lib/lab'
import { coffeeEditionLabel } from '@/lib/utils'
import {
  createExperiment,
  getCafeLog,
  listActiveBags,
  listCoffees,
  listExperiments,
  updateExperiment,
} from '@/services/data'
import type { Experiment } from '@/types'

const labels: Record<Experiment['type'], string> = {
  temperature: 'Temperatura',
  grind: 'Molienda',
  ratio: 'Ratio',
  method: 'Método',
  agitation: 'Agitación',
  time: 'Tiempo',
  recipe: 'Receta propia vs colectiva',
}

export function ExperimentsPage() {
  const { user } = useAuth(),
    client = useQueryClient(),
    [creating, setCreating] = useState(false)
  const [draft, setDraft] = useState<{
    coffeeId: string
    activeBagId: string
    type: Experiment['type']
    hypothesis: string
    valueA: string
    valueB: string
  }>({ coffeeId: '', activeBagId: '', type: 'temperature', hypothesis: '', valueA: '92 °C', valueB: '95 °C' })
  const { data: coffees = [] } = useQuery({
    queryKey: ['coffees'],
    queryFn: listCoffees,
    staleTime: 5 * 60_000,
  })
  const { data: bags = [] } = useQuery({
    queryKey: ['active-bags', user?.uid],
    queryFn: () => listActiveBags(user!.uid),
    enabled: !!user,
  })
  const { data: experiments = [] } = useQuery({
    queryKey: ['experiments', user?.uid],
    queryFn: () => listExperiments(user!.uid),
    enabled: !!user,
  })
  function selectBag(id: string) {
    const bag = bags.find((item) => item.id === id)
    setDraft({ ...draft, activeBagId: id, coffeeId: bag?.coffeeId || draft.coffeeId })
  }
  async function create() {
    if (!user || !draft.coffeeId || !draft.valueA || !draft.valueB) return
    await createExperiment(user.uid, {
      coffeeId: draft.coffeeId,
      activeBagId: draft.activeBagId || null,
      type: draft.type,
      hypothesis: draft.hypothesis || null,
      valueA: draft.valueA,
      valueB: draft.valueB,
    })
    setCreating(false)
    await client.invalidateQueries({ queryKey: ['experiments', user.uid] })
  }
  return (
    <Page
      eyebrow="Aprender comparando"
      title="Comparar dos preparaciones"
      description="Un pequeño experimento cotidiano: mantén el resto constante y cambia una sola variable."
      action={
        <Button variant="accent" onClick={() => setCreating(!creating)}>
          <Plus size={16} /> Nueva comparación
        </Button>
      }
    >
      {creating && (
        <Card className="mb-6 grid gap-4 p-6 md:grid-cols-2">
          <Field label="Café en uso (opcional)">
            <select
              className="min-h-11 rounded-xl border border-espresso/15 bg-white px-3"
              value={draft.activeBagId}
              onChange={(e) => selectBag(e.target.value)}
            >
              <option value="">Sin café en uso</option>
              {bags.map((bag) => (
                <option value={bag.id} key={bag.id}>
                  {bag.coffeeName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Café">
            <select
              className="min-h-11 rounded-xl border border-espresso/15 bg-white px-3"
              value={draft.coffeeId}
              onChange={(e) => setDraft({ ...draft, coffeeId: e.target.value })}
            >
              <option value="">Selecciona</option>
              {coffees.map((coffee) => (
                <option value={coffee.id} key={coffee.id}>
                  {coffeeEditionLabel(coffee)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Variable">
            <select
              className="min-h-11 rounded-xl border border-espresso/15 bg-white px-3"
              value={draft.type}
              onChange={(e) => setDraft({ ...draft, type: e.target.value as Experiment['type'] })}
            >
              {Object.entries(labels).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Pregunta o hipótesis (opcional)">
            <Input
              value={draft.hypothesis}
              onChange={(e) => setDraft({ ...draft, hypothesis: e.target.value })}
              placeholder="¿Cuál resalta más dulzor?"
            />
          </Field>
          <Field label="Valor A">
            <Input value={draft.valueA} onChange={(e) => setDraft({ ...draft, valueA: e.target.value })} />
          </Field>
          <Field label="Valor B">
            <Input value={draft.valueB} onChange={(e) => setDraft({ ...draft, valueB: e.target.value })} />
          </Field>
          <Button
            className="md:col-span-2"
            onClick={() => void create()}
            disabled={!draft.coffeeId || !draft.valueA || !draft.valueB}
          >
            Crear comparación guiada
          </Button>
        </Card>
      )}
      <div className="space-y-5">
        {experiments.map((experiment) => (
          <ExperimentCard
            key={experiment.id}
            experiment={experiment}
            coffeeName={coffees.find((coffee) => coffee.id === experiment.coffeeId)?.name || 'Café'}
            onChange={() => client.invalidateQueries({ queryKey: ['experiments', user?.uid] })}
          />
        ))}
        {!experiments.length && !creating && (
          <Card className="p-10 text-center">
            <FlaskConical className="mx-auto text-leaf" />
            <h2 className="mt-4 font-display text-3xl">Tu primera comparación</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-soft">
              Elige dos valores. El sistema te recordará qué mantener constante y conectará ambas preparaciones.
            </p>
            <Button className="mt-5" onClick={() => setCreating(true)}>
              Empezar
            </Button>
          </Card>
        )}
      </div>
    </Page>
  )
}

function ExperimentCard({
  experiment,
  coffeeName,
  onChange,
}: {
  experiment: Experiment
  coffeeName: string
  onChange: () => Promise<unknown>
}) {
  const { user } = useAuth(),
    [conclusion, setConclusion] = useState(experiment.conclusion || '')
  const { data: a } = useQuery({
    queryKey: ['cafe-log', experiment.cafeLogAId],
    queryFn: () => getCafeLog(experiment.cafeLogAId!),
    enabled: !!experiment.cafeLogAId,
  })
  const { data: b } = useQuery({
    queryKey: ['cafe-log', experiment.cafeLogBId],
    queryFn: () => getCafeLog(experiment.cafeLogBId!),
    enabled: !!experiment.cafeLogBId,
  })
  const comparison = a && b ? comparePreparations(a, b) : null
  const base = `/registrar?coffee=${experiment.coffeeId}${experiment.activeBagId ? `&bag=${experiment.activeBagId}` : ''}&experiment=${experiment.id}`
  async function finish(preferred: 'A' | 'B' | 'tie') {
    if (!user) return
    await updateExperiment(user.uid, experiment.id, {
      preferredOption: preferred,
      conclusion: conclusion || null,
    })
    await onChange()
  }
  return (
    <Card className="p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.16em] text-leaf">
            {labels[experiment.type]} · {experiment.status === 'completed' ? 'Completada' : 'En curso'}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold">{coffeeName}</h2>
          {experiment.hypothesis && <p className="mt-1 text-sm text-soft">{experiment.hypothesis}</p>}
        </div>
        <span className="rounded-full bg-cream px-3 py-1.5 text-xs font-bold sm:ml-auto">
          {experiment.valueA} vs {experiment.valueB}
        </span>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-cream p-4">
          <strong>Mantén constante</strong>
          <ul className="mt-2 grid gap-1 text-sm text-soft">
            {experiment.controlledVariables.map((item) => (
              <li key={item}>· {item}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl bg-caramel/10 p-4">
          <strong>Cambia</strong>
          <p className="mt-2 text-sm">
            Taza A: {experiment.valueA}
            <br />
            Taza B: {experiment.valueB}
          </p>
        </div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link className={buttonVariants({ variant: a ? 'outline' : 'accent' })} to={`${base}&option=A`}>
          {a ? (
            <>
              <Check size={16} /> Taza A registrada
            </>
          ) : (
            <>
              Registrar taza A <ArrowRight size={16} />
            </>
          )}
        </Link>
        <Link
          className={buttonVariants({ variant: b ? 'outline' : 'accent' })}
          to={`${base}&option=B${a ? `&parent=${a.id}` : ''}`}
        >
          {b ? (
            <>
              <Check size={16} /> Taza B registrada
            </>
          ) : (
            <>
              Registrar taza B <ArrowRight size={16} />
            </>
          )}
        </Link>
      </div>
      {a && b && (
        <div className="mt-5 border-t border-espresso/10 pt-5">
          <h3 className="font-bold">Lo que observaste</h3>
          <p className="mt-2 text-sm leading-6 text-soft">
            {comparison?.changeText} {comparison?.resultText}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
            {(['sweetness', 'acidity', 'body'] as const).map((key) => (
              <div className="rounded-xl bg-cream p-3" key={key}>
                <span className="block capitalize text-soft">{key}</span>
                <strong>
                  {a[key]} → {b[key]}
                </strong>
              </div>
            ))}
          </div>
          <Field label="Conclusión personal">
            <Input
              value={conclusion}
              onChange={(e) => setConclusion(e.target.value)}
              placeholder="La taza B me resultó…"
            />
          </Field>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={experiment.preferredOption === 'A' ? 'default' : 'outline'}
              onClick={() => void finish('A')}
            >
              Prefiero A
            </Button>
            <Button
              size="sm"
              variant={experiment.preferredOption === 'B' ? 'default' : 'outline'}
              onClick={() => void finish('B')}
            >
              Prefiero B
            </Button>
            <Button
              size="sm"
              variant={experiment.preferredOption === 'tie' ? 'default' : 'outline'}
              onClick={() => void finish('tie')}
            >
              Empate
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}
