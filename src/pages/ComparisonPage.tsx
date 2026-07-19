import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, GitCompareArrows, Lightbulb, LoaderCircle, Sparkles } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Avatar } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { getCollaboration, listCollaborationParticipants } from '@/features/social/service'
import type { GroupComparisonParticipant } from '@/features/social/types'
import { summarizeGroupComparison } from '@/features/social/utils'
import { useLanguage, Language } from '@/lib/i18n'

export function ComparisonPage() {
  const routeParams = useParams()
  const comparisonId = routeParams.comparisonId || routeParams.collaborationId || ''
  const { user } = useAuth()
  const { language } = useLanguage()
  const collaborationQuery = useQuery({
    queryKey: ['social', 'collaboration', comparisonId],
    queryFn: () => getCollaboration(comparisonId),
    enabled: !!comparisonId && !!user,
  })
  const participantsQuery = useQuery({
    queryKey: ['social', 'collaboration-participants', comparisonId],
    queryFn: () => listCollaborationParticipants(comparisonId),
    enabled: !!comparisonId && !!user,
  })

  if (!user) {
    return (
      <Page narrow>
        <EmptyState
          eyebrow={language === 'es' ? 'Comparación compartida' : 'Shared comparison'}
          title={language === 'es' ? 'Ingresa para ver esta comparación' : 'Sign in to see this comparison'}
          description={language === 'es' ? 'Los resultados de una sesión solo están disponibles para sus participantes.' : 'Session results are only available to its participants.'}
          actionLabel={language === 'es' ? 'Ingresar' : 'Sign in'}
          actionTo="/login"
        />
      </Page>
    )
  }

  if (!comparisonId) {
    return <ComparisonMissing language={language} />
  }

  if (collaborationQuery.isLoading || participantsQuery.isLoading) {
    return (
      <Page narrow>
        <Card className="grid min-h-80 place-items-center" role="status">
          <p className="flex items-center gap-2 text-sm font-semibold text-soft">
            <LoaderCircle className="animate-spin" />
            {language === 'es' ? 'Comparando resultados…' : 'Comparing results…'}
          </p>
        </Card>
      </Page>
    )
  }

  if (collaborationQuery.isError || participantsQuery.isError) {
    return (
      <Page narrow>
        <Card className="p-9 text-center">
          <h1 className="font-display text-3xl">{language === 'es' ? 'No pudimos abrir la comparación' : 'We could not open the comparison'}</h1>
          <p className="mt-3 text-sm text-soft">{language === 'es' ? 'Revisa tu conexión o confirma que participas en esta sesión.' : 'Check your connection or confirm you are part of this session.'}</p>
          <Button className="mt-5" variant="outline" onClick={() => void Promise.all([collaborationQuery.refetch(), participantsQuery.refetch()])}>
            {language === 'es' ? 'Reintentar' : 'Retry'}
          </Button>
        </Card>
      </Page>
    )
  }

  const collaboration = collaborationQuery.data
  if (!collaboration) return <ComparisonMissing language={language} />

  const summary = summarizeGroupComparison(participantsQuery.data || [])
  const recipe = collaboration.recipeSnapshot
  const formatScore = (score: number | null) => score === null ? '—' : score.toLocaleString(language === 'es' ? 'es-CL' : 'en-US', { maximumFractionDigits: 2 })
  const baseParameters = [
    recipe.method,
    recipe.coffeeName,
    recipe.coffeeDoseGrams !== undefined ? `${recipe.coffeeDoseGrams} g` : '',
    recipe.waterInputGrams !== undefined ? `${recipe.waterInputGrams} g` : '',
    recipe.waterTemperatureC !== undefined ? `${recipe.waterTemperatureC} °C` : '',
    recipe.brewTimeSeconds !== undefined ? duration(recipe.brewTimeSeconds) : '',
  ].filter(Boolean).join(' · ')

  return (
    <Page
      eyebrow={language === 'es' ? 'Comparación entre amigos' : 'Friends comparison'}
      title={language === 'es' ? 'Misma receta, distintos equipos' : 'Same recipe, different gear'}
      description={language === 'es' ? 'Compara evaluaciones individuales sin perder el contexto de cada preparación.' : 'Compare individual evaluations without losing each brew’s context.'}
      action={<Link className={buttonVariants({ variant: 'outline' })} to={`/sesiones/${comparisonId}`}><ArrowLeft size={16} /> {language === 'es' ? 'Volver a la sesión' : 'Back to session'}</Link>}
    >
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-caramel to-espresso p-6 text-white md:p-8">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-white/70">{language === 'es' ? 'Receta base' : 'Base recipe'}</p>
          <h2 className="mt-2 font-display text-3xl">{recipe.title}</h2>
          <p className="mt-2 text-sm text-white/75">{recipe.versionLabel ? `v${recipe.versionLabel}` : ''}</p>
          {baseParameters && <p className="mt-4 max-w-3xl font-mono text-sm leading-6 text-white/80">{baseParameters}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3 p-5 text-center sm:grid-cols-4">
          <Metric value={summary.participants.length} label={language === 'es' ? 'Participantes' : 'Participants'} />
          <Metric value={summary.ratedParticipants} label={language === 'es' ? 'Evaluaciones' : 'Ratings'} />
          <Metric value={formatScore(summary.averageScore)} label={language === 'es' ? 'Promedio /10' : 'Average /10'} />
          <Metric value={formatScore(summary.scoreRange)} label={language === 'es' ? 'Rango' : 'Range'} />
        </div>
      </Card>

      {summary.participants.length > 0 ? (
        <section className="mt-7">
          <div className="mb-4 flex items-center gap-2">
            <GitCompareArrows className="text-leaf" />
            <h2 className="font-display text-3xl">{language === 'es' ? 'Resultados individuales' : 'Individual results'}</h2>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {summary.participants.map((participant) => (
              <ParticipantComparison key={participant.userId} participant={participant} language={language} />
            ))}
          </div>
        </section>
      ) : (
        <EmptyState
          className="mt-7"
          eyebrow={language === 'es' ? 'Resultados' : 'Results'}
          title={language === 'es' ? 'Aún no hay participantes' : 'No participants yet'}
          description={language === 'es' ? 'Invita personas desde la sesión para comenzar la comparación.' : 'Invite people from the session to start the comparison.'}
          actionLabel={language === 'es' ? 'Abrir sesión' : 'Open session'}
          actionTo={`/sesiones/${comparisonId}`}
        />
      )}

      <Card className="mt-7 border-caramel/20 bg-caramel/5 p-6 md:flex md:items-center md:gap-5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-caramel/10 text-caramel"><Lightbulb size={20} /></span>
        <div className="mt-3 md:mt-0">
          <p className="font-bold">{language === 'es' ? 'Los ajustes de molienda son referencias individuales' : 'Grind settings are individual references'}</p>
          <p className="mt-1 text-sm leading-6 text-soft">{language === 'es' ? 'No asumimos equivalencias exactas de clics entre molinos distintos. Interpreta cada ajuste junto con el modelo, el resultado y las notas.' : 'We do not assume exact click equivalence across different grinders. Read each setting together with its model, result and notes.'}</p>
        </div>
      </Card>

      {collaboration.recipeId && collaboration.recipeVersionId && (
        <Card className="mt-5 flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-leaf/10 text-leaf"><Sparkles size={20} /></span>
          <div>
            <p className="font-bold">{language === 'es' ? '¿Encontraste una mejora?' : 'Found an improvement?'}</p>
            <p className="mt-1 text-sm text-soft">{language === 'es' ? 'Crea una versión propia y conserva la genealogía y autoría de la receta.' : 'Create your own version while preserving recipe lineage and authorship.'}</p>
          </div>
          <Link className={`${buttonVariants({ variant: 'accent' })} sm:ml-auto`} to={`/recetas/nueva?recipe=${collaboration.recipeId}&version=${collaboration.recipeVersionId}&fork=1`}>
            {language === 'es' ? 'Crear versión' : 'Create version'}
          </Link>
        </Card>
      )}
    </Page>
  )
}

function ParticipantComparison({ participant, language }: { participant: GroupComparisonParticipant; language: Language }) {
  const equipment = participant.equipment
  const parameters = participant.parameters
  const equipmentLine = [equipment?.brewer, equipment?.grinder, equipment?.grindSetting].filter(Boolean).join(' · ')
  const parameterItems = [
    parameters?.doseG !== undefined ? [language === 'es' ? 'Dosis' : 'Dose', `${parameters.doseG} g`] : null,
    parameters?.waterG !== undefined ? [language === 'es' ? 'Agua' : 'Water', `${parameters.waterG} g`] : null,
    parameters?.ratio !== undefined ? ['Ratio', `1:${parameters.ratio}`] : null,
    parameters?.temperatureC !== undefined ? [language === 'es' ? 'Temperatura' : 'Temperature', `${parameters.temperatureC} °C`] : null,
    parameters?.brewTimeSeconds !== undefined ? [language === 'es' ? 'Tiempo' : 'Time', duration(parameters.brewTimeSeconds)] : null,
  ].filter((item): item is string[] => item !== null)
  const photoUrl = safeHttpsUrl(participant.photoUrl)
  return (
    <Card className="p-5 md:p-6">
      {photoUrl && <img className="mb-5 h-48 w-full rounded-2xl object-cover" src={photoUrl} alt={language === 'es' ? `Preparación de ${participant.displayName}` : `${participant.displayName}'s brew`} />}
      <div className="flex items-center gap-3">
        <Avatar name={participant.displayName} src={participant.avatarUrl} />
        <div className="min-w-0">
          <p className="truncate font-bold">{participant.displayName}</p>
          <p className="truncate text-xs text-soft">{equipmentLine || (language === 'es' ? 'Equipo no informado' : 'Gear not provided')}</p>
        </div>
        <strong className="ml-auto text-2xl">
          {participant.score !== undefined ? participant.score.toLocaleString(language === 'es' ? 'es-CL' : 'en-US', { maximumFractionDigits: 2 }) : '—'}
          {participant.score !== undefined && <small className="text-xs text-soft">/10</small>}
        </strong>
      </div>
      {parameterItems.length > 0 && (
        <dl className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-cream p-4 sm:grid-cols-3">
          {parameterItems.map(([label, value]) => <div key={label}><dt className="text-[10px] font-bold uppercase tracking-wider text-soft">{label}</dt><dd className="mt-1 font-mono text-sm font-bold">{value}</dd></div>)}
        </dl>
      )}
      {parameters?.technique && <p className="mt-4 text-sm leading-6"><strong>{language === 'es' ? 'Técnica:' : 'Technique:'}</strong> {parameters.technique}</p>}
      {parameters?.pours && parameters.pours.length > 0 && <p className="mt-2 text-xs text-soft"><strong>{language === 'es' ? 'Vertidos:' : 'Pours:'}</strong> {parameters.pours.join(' · ')}</p>}
      {participant.sensoryNotes.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {participant.sensoryNotes.map((note) => <span className="rounded-full bg-mint px-3 py-1 text-xs font-semibold text-leaf" key={note}>{note}</span>)}
        </div>
      )}
      {participant.comment && <p className="mt-4 border-t border-espresso/10 pt-4 text-sm leading-6 text-soft">{participant.comment}</p>}
    </Card>
  )
}

function Metric({ value, label }: { value: string | number; label: string }) {
  return <div><strong className="font-display text-2xl">{value}</strong><span className="mt-1 block text-xs text-soft">{label}</span></div>
}

function ComparisonMissing({ language }: { language: Language }) {
  return (
    <Page narrow>
      <EmptyState
        eyebrow={language === 'es' ? 'Comparación' : 'Comparison'}
        title={language === 'es' ? 'Comparación no encontrada' : 'Comparison not found'}
        description={language === 'es' ? 'El enlace puede ser incorrecto o la sesión ya no está disponible.' : 'The link may be incorrect or the session may no longer be available.'}
        actionLabel={language === 'es' ? 'Volver a comunidad' : 'Back to community'}
        actionTo="/comunidad"
      />
    </Page>
  )
}

function duration(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(Math.round(seconds % 60)).padStart(2, '0')}`
}

function safeHttpsUrl(value?: string) {
  if (!value) return ''
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.toString() : ''
  } catch {
    return ''
  }
}
