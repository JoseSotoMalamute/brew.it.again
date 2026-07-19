import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, GitCompareArrows, LoaderCircle, Save, Send, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Avatar } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Field, Input, Textarea } from '@/components/ui/field'
import { InvitationDialog } from '@/features/social/components/InvitationDialog'
import { SocialDiscussion } from '@/features/social/components/SocialDiscussion'
import {
  createCollaboration,
  getCollaboration,
  listCollaborationParticipants,
  saveParticipantResult,
} from '@/features/social/service'
import type { CollaborationParticipant } from '@/features/social/types'
import { getRecipe, getRecipeVersion } from '@/features/recipes/repository'
import { useLanguage, Language } from '@/lib/i18n'
import type { Recipe, RecipeVersion, UserProfile } from '@/types'

export function CollaborationPage() {
  const routeParams = useParams()
  const collaborationId = routeParams.collaborationId || routeParams.sessionId || ''
  const [searchParams] = useSearchParams()
  const recipeFromUrl = searchParams.get('recipe') || ''
  const versionFromUrl = searchParams.get('version') || ''
  const { user, profile } = useAuth()
  const { language } = useLanguage()
  const navigate = useNavigate()
  const [inviting, setInviting] = useState(false)
  const collaborationQuery = useQuery({
    queryKey: ['social', 'collaboration', collaborationId],
    queryFn: () => getCollaboration(collaborationId),
    enabled: !!collaborationId,
  })
  const collaboration = collaborationQuery.data || null
  const collaborationRecord = asRecord(collaboration)
  const recipeId = stringFrom(collaborationRecord.recipeId) || stringFrom(asRecord(collaborationRecord.recipe).id) || recipeFromUrl
  const versionId = stringFrom(collaborationRecord.recipeVersionId) || stringFrom(asRecord(collaborationRecord.version).id) || versionFromUrl
  const recipeQuery = useQuery({ queryKey: ['recipe', recipeId], queryFn: () => getRecipe(recipeId), enabled: !!recipeId })
  const versionQuery = useQuery({ queryKey: ['recipe-version', versionId], queryFn: () => getRecipeVersion(versionId), enabled: !!versionId })
  const participantsQuery = useQuery({
    queryKey: ['social', 'collaboration-participants', collaborationId],
    queryFn: () => listCollaborationParticipants(collaborationId),
    enabled: !!collaborationId,
  })

  if (!user || !profile) {
    return <Page narrow><EmptyState eyebrow={language === 'es' ? 'Preparación compartida' : 'Shared brew'} title={language === 'es' ? 'Ingresa para preparar con otras personas' : 'Sign in to brew with others'} description={language === 'es' ? 'Las sesiones solo son visibles para sus participantes.' : 'Sessions are visible only to their participants.'} actionLabel={language === 'es' ? 'Ingresar' : 'Sign in'} actionTo="/login" /></Page>
  }

  if (!collaborationId) {
    if (recipeQuery.isLoading || versionQuery.isLoading) return <Loading language={language} />
    if (!recipeQuery.data || !versionQuery.data) return <Page narrow><EmptyState eyebrow={language === 'es' ? 'Nueva sesión' : 'New session'} title={language === 'es' ? 'Selecciona una receta primero' : 'Choose a recipe first'} description={language === 'es' ? 'Abre una receta y elige “Invitar a preparar”.' : 'Open a recipe and choose “Invite to brew”.'} actionLabel={language === 'es' ? 'Explorar recetas' : 'Explore recipes'} actionTo="/recetas/explorar" /></Page>
    return <CollaborationCreator host={profile} recipe={recipeQuery.data} version={versionQuery.data} language={language} onCreated={(id) => navigate(`/sesiones/${id}`, { replace: true })} />
  }

  if (collaborationQuery.isLoading || participantsQuery.isLoading) return <Loading language={language} />
  if (collaborationQuery.isError || participantsQuery.isError) return <Page narrow><Card className="p-9 text-center"><h1 className="font-display text-3xl">{language === 'es' ? 'No pudimos abrir la sesión' : 'We could not open the session'}</h1><p className="mt-3 text-sm text-soft">{language === 'es' ? 'Revisa tu conexión o confirma que eres participante.' : 'Check your connection or confirm that you are a participant.'}</p><Button className="mt-5" variant="outline" onClick={() => void Promise.all([collaborationQuery.refetch(), participantsQuery.refetch()])}>{language === 'es' ? 'Reintentar' : 'Retry'}</Button></Card></Page>
  if (!collaboration) return <Page narrow><EmptyState eyebrow={language === 'es' ? 'Sesión' : 'Session'} title={language === 'es' ? 'Sesión no encontrada' : 'Session not found'} description={language === 'es' ? 'El enlace puede ser incorrecto o la sesión ya no está disponible.' : 'The link may be incorrect or the session may no longer be available.'} actionLabel={language === 'es' ? 'Volver a comunidad' : 'Back to community'} actionTo="/comunidad" /></Page>

  const participants = participantsQuery.data || []
  const recipe = recipeQuery.data || null
  const version = versionQuery.data || null
  const title = stringFrom(collaborationRecord.title) || recipe?.title || stringFrom(asRecord(collaborationRecord.recipe).title) || (language === 'es' ? 'Preparación compartida' : 'Shared brew')
  const currentParticipant = participants.find((participant) => participantUserId(participant) === profile.uid)
  const completed = participants.filter((participant) => !!participantResult(participant)).length

  return (
    <Page
      eyebrow={language === 'es' ? 'Preparar con amigos' : 'Brew with friends'}
      title={title}
      description={language === 'es' ? 'Cada persona conserva su equipo, parámetros, evaluación y notas individuales.' : 'Each person keeps their own gear, parameters, rating and notes.'}
      action={<div className="flex flex-wrap gap-2"><Button variant="accent" onClick={() => setInviting(true)}><Send size={16} /> {language === 'es' ? 'Invitar' : 'Invite'}</Button>{completed >= 2 && <Link className={buttonVariants({ variant: 'outline' })} to={`/comparar/${collaborationId}`}><GitCompareArrows size={16} /> {language === 'es' ? 'Comparar' : 'Compare'}</Link>}</div>}
    >
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-leaf to-espresso p-6 text-white md:p-8">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-white/70">{recipe?.method || stringFrom(asRecord(collaborationRecord.recipe).method) || (language === 'es' ? 'Receta base' : 'Base recipe')}</p>
          <h2 className="mt-2 font-display text-3xl">{recipe?.title || stringFrom(asRecord(collaborationRecord.recipe).title) || title}</h2>
          <p className="mt-3 font-mono text-sm text-white/75">{version ? `v${version.versionLabel || version.versionNumber}` : stringFrom(asRecord(collaborationRecord.version).versionLabel)}{version?.parameters.coffeeDoseGrams ? ` · ${version.parameters.coffeeDoseGrams} g / ${version.parameters.waterInputGrams} g` : ''}</p>
        </div>
        <div className="grid grid-cols-3 gap-3 p-5 text-center">
          <Metric value={participants.length} label={language === 'es' ? 'Participantes' : 'Participants'} />
          <Metric value={completed} label={language === 'es' ? 'Resultados' : 'Results'} />
          <Metric value={collaborationStatus(collaborationRecord, language)} label={language === 'es' ? 'Estado' : 'Status'} />
        </div>
      </Card>

      <section className="mt-7">
        <div className="mb-4 flex items-center gap-2"><Users className="text-leaf" /><h2 className="font-display text-3xl">{language === 'es' ? 'Personas y resultados' : 'People and results'}</h2></div>
        <div className="grid gap-4 lg:grid-cols-2">
          {participants.map((participant) => <ParticipantCard key={participant.id} participant={participant} language={language} />)}
        </div>
      </section>

      {currentParticipant ? (
        <ParticipantResultForm key={currentParticipant.id} collaborationId={collaborationId} profile={profile} participant={currentParticipant} language={language} />
      ) : (
        <Card className="mt-7 border-caramel/20 bg-caramel/5 p-6"><p className="font-bold">{language === 'es' ? 'Aún no eres participante de esta sesión.' : 'You are not a participant in this session yet.'}</p><p className="mt-2 text-sm text-soft">{language === 'es' ? 'Acepta la invitación correspondiente antes de guardar un resultado.' : 'Accept the corresponding invitation before saving a result.'}</p></Card>
      )}

      <SocialDiscussion targetType="brewCollaboration" targetId={collaborationId} />

      <InvitationDialog open={inviting} onClose={() => setInviting(false)} inviterProfile={profile} recipe={recipe} recipeVersion={version} collaborationId={collaborationId} defaultType="join_brew_session" />
    </Page>
  )
}

function CollaborationCreator({ host, recipe, version, language, onCreated }: { host: UserProfile; recipe: Recipe; version: RecipeVersion; language: Language; onCreated: (id: string) => void }) {
  const [title, setTitle] = useState(`${recipe.title} · ${language === 'es' ? 'sesión compartida' : 'shared session'}`)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function create() {
    setPending(true); setError('')
    try { const created = await createCollaboration({ host, recipe, version, title: title.trim() || undefined }); const id = stringFrom(asRecord(created).id) || stringFrom(asRecord(asRecord(created).collaboration).id); if (!id) throw new Error('missing-id'); onCreated(id) }
    catch { setError(language === 'es' ? 'No pudimos crear la sesión.' : 'We could not create the session.') }
    finally { setPending(false) }
  }
  return <Page narrow eyebrow={language === 'es' ? 'Nueva sesión' : 'New session'} title={language === 'es' ? 'Preparen la misma receta' : 'Brew the same recipe'} description={language === 'es' ? 'Cada participante podrá usar su propio equipo y guardar su evaluación.' : 'Each participant can use their own gear and save their own evaluation.'}><Card className="p-6 md:p-8"><p className="text-xs font-bold uppercase tracking-wider text-leaf">{recipe.method} · v{version.versionLabel || version.versionNumber}</p><h2 className="mt-2 text-2xl font-extrabold">{recipe.title}</h2><Field className="mt-6" label={language === 'es' ? 'Nombre de la sesión' : 'Session name'}><Input maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} /></Field><Button className="mt-5 w-full" variant="accent" disabled={pending || !title.trim()} onClick={() => void create()}>{pending ? <LoaderCircle className="animate-spin" size={17} /> : <Users size={17} />} {pending ? (language === 'es' ? 'Creando…' : 'Creating…') : (language === 'es' ? 'Crear sesión' : 'Create session')}</Button>{error && <p role="alert" className="mt-4 text-sm font-semibold text-fruit">{error}</p>}</Card></Page>
}

function ParticipantCard({ participant, language }: { participant: CollaborationParticipant; language: Language }) {
  const record = asRecord(participant)
  const person = participantProfile(record)
  const result = participantResult(participant)
  const resultRecord = asRecord(result)
  const equipment = asRecord(resultRecord.equipment)
  const parameters = asRecord(resultRecord.parameters)
  const score = scoreFrom(resultRecord)
  const parameterLine = brewParameterLine(parameters, language)
  const photoUrl = safeHttpsUrl(stringFrom(resultRecord.photoUrl))
  return <Card className="p-5"><div className="flex items-center gap-3"><Avatar name={person.displayName} src={person.avatarUrl} /><div><p className="font-bold">{person.displayName}</p><p className="text-xs text-soft">@{person.username} · {participantStatus(record, language)}</p></div>{score !== null && <span className="ml-auto text-xl font-extrabold">{score.toLocaleString(language === 'es' ? 'es-CL' : 'en-US')}<small className="text-xs text-soft">/10</small></span>}</div>{result ? <div className="mt-4 rounded-2xl bg-cream p-4 text-sm">{photoUrl && <img className="mb-4 h-40 w-full rounded-xl object-cover" src={photoUrl} alt={language === 'es' ? `Preparación de ${person.displayName}` : `${person.displayName}'s brew`} />}<p className="font-mono font-bold">{stringFrom(equipment.grinder) || (language === 'es' ? 'Molino no informado' : 'Grinder not provided')}{stringFrom(equipment.grindSetting) ? ` · ${stringFrom(equipment.grindSetting)}` : ''}</p>{parameterLine && <p className="mt-2 font-mono text-xs leading-6 text-soft">{parameterLine}</p>}{stringFrom(parameters.technique) && <p className="mt-2 text-soft">{stringFrom(parameters.technique)}</p>}{arrayFrom(resultRecord.sensoryNotes).length > 0 && <p className="mt-2 text-soft">{arrayFrom(resultRecord.sensoryNotes).join(' · ')}</p>}{stringFrom(resultRecord.comment) && <p className="mt-3 leading-6">{stringFrom(resultRecord.comment)}</p>}</div> : <p className="mt-4 rounded-xl border border-dashed border-espresso/15 p-4 text-sm text-soft">{language === 'es' ? 'Resultado pendiente.' : 'Result pending.'}</p>}</Card>
}

function ParticipantResultForm({ collaborationId, profile, participant, language }: { collaborationId: string; profile: UserProfile; participant: CollaborationParticipant; language: Language }) {
  const client = useQueryClient()
  const existing = asRecord(participantResult(participant))
  const existingEquipment = asRecord(existing.equipment)
  const existingParameters = asRecord(existing.parameters)
  const [draft, setDraft] = useState({
    brewer: stringFrom(existingEquipment.brewer),
    grinder: stringFrom(existingEquipment.grinder),
    grindSetting: stringFrom(existingEquipment.grindSetting),
    doseG: numberText(existingParameters.doseG),
    waterG: numberText(existingParameters.waterG),
    temperatureC: numberText(existingParameters.temperatureC),
    brewTimeSeconds: numberText(existingParameters.brewTimeSeconds),
    technique: stringFrom(existingParameters.technique),
    pours: arrayFrom(existingParameters.pours).join(', '),
    score: numberText(existing.score),
    sensoryNotes: arrayFrom(existing.sensoryNotes).join(', '),
    comment: stringFrom(existing.comment),
    photoUrl: stringFrom(existing.photoUrl),
  })
  const [pending, setPending] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  async function save() {
    setPending(true); setSaved(false); setError('')
    try {
      const doseG = optionalNumber(draft.doseG)
      const waterG = optionalNumber(draft.waterG)
      const result: Partial<CollaborationParticipant> = {
        equipment: {
          brewer: draft.brewer.trim() || undefined,
          grinder: draft.grinder.trim() || undefined,
          grindSetting: draft.grindSetting.trim() || undefined,
        },
        parameters: {
          doseG,
          waterG,
          ratio: doseG && waterG ? Number((waterG / doseG).toFixed(2)) : undefined,
          temperatureC: optionalNumber(draft.temperatureC),
          brewTimeSeconds: optionalNumber(draft.brewTimeSeconds),
          technique: draft.technique.trim().slice(0, 300) || undefined,
          pours: draft.pours.split(',').map((item) => item.trim()).filter(Boolean).slice(0, 12),
        },
        score: optionalNumber(draft.score),
        sensoryNotes: draft.sensoryNotes.split(',').map((item) => item.trim()).filter(Boolean).slice(0, 12),
        comment: draft.comment.trim().slice(0, 500) || undefined,
        photoUrl: safeHttpsUrl(draft.photoUrl) || undefined,
        status: 'completed',
      }
      await saveParticipantResult(collaborationId, profile, result)
      await client.invalidateQueries({ queryKey: ['social', 'collaboration-participants', collaborationId] })
      setSaved(true)
    } catch { setError(language === 'es' ? 'No pudimos guardar tu resultado.' : 'We could not save your result.') }
    finally { setPending(false) }
  }
  return <Card className="mt-7 p-6 md:p-8"><p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">{language === 'es' ? 'Tu resultado individual' : 'Your individual result'}</p><h2 className="mt-2 font-display text-3xl">{language === 'es' ? '¿Cómo preparaste y qué percibiste?' : 'How did you brew and what did you perceive?'}</h2><div className="mt-6 grid gap-4 sm:grid-cols-2"><Field label={language === 'es' ? 'Método / dripper' : 'Method / brewer'}><Input maxLength={100} value={draft.brewer} onChange={(event) => setDraft({ ...draft, brewer: event.target.value })} /></Field><Field label={language === 'es' ? 'Molino' : 'Grinder'}><Input maxLength={100} value={draft.grinder} onChange={(event) => setDraft({ ...draft, grinder: event.target.value })} /></Field><Field label={language === 'es' ? 'Ajuste de molienda (tal como lo usaste)' : 'Grind setting (as used)'}><Input maxLength={100} value={draft.grindSetting} onChange={(event) => setDraft({ ...draft, grindSetting: event.target.value })} /></Field><Field label={language === 'es' ? 'Puntuación /10' : 'Score /10'}><Input type="number" min={0} max={10} step="0.1" value={draft.score} onChange={(event) => setDraft({ ...draft, score: event.target.value })} /></Field><Field label={language === 'es' ? 'Dosis (g)' : 'Dose (g)'}><Input type="number" min={1} max={100} step="0.1" value={draft.doseG} onChange={(event) => setDraft({ ...draft, doseG: event.target.value })} /></Field><Field label={language === 'es' ? 'Agua (g)' : 'Water (g)'}><Input type="number" min={1} max={5000} step="0.1" value={draft.waterG} onChange={(event) => setDraft({ ...draft, waterG: event.target.value })} /></Field><Field label={language === 'es' ? 'Temperatura (°C)' : 'Temperature (°C)'}><Input type="number" min={0} max={110} step="0.1" value={draft.temperatureC} onChange={(event) => setDraft({ ...draft, temperatureC: event.target.value })} /></Field><Field label={language === 'es' ? 'Tiempo total (s)' : 'Total time (s)'}><Input type="number" min={0} max={7200} step="1" value={draft.brewTimeSeconds} onChange={(event) => setDraft({ ...draft, brewTimeSeconds: event.target.value })} /></Field><Field className="sm:col-span-2" label={language === 'es' ? 'Técnica' : 'Technique'}><Input maxLength={300} value={draft.technique} onChange={(event) => setDraft({ ...draft, technique: event.target.value })} /></Field><Field className="sm:col-span-2" label={language === 'es' ? 'Vertidos, separados por coma' : 'Pours, separated by commas'}><Input maxLength={400} value={draft.pours} onChange={(event) => setDraft({ ...draft, pours: event.target.value })} /></Field><Field className="sm:col-span-2" label={language === 'es' ? 'Notas sensoriales, separadas por coma' : 'Sensory notes, separated by commas'}><Input maxLength={400} value={draft.sensoryNotes} onChange={(event) => setDraft({ ...draft, sensoryNotes: event.target.value })} /></Field><Field className="sm:col-span-2" label={language === 'es' ? 'Foto opcional (URL HTTPS)' : 'Optional photo (HTTPS URL)'}><Input type="url" maxLength={1000} placeholder="https://…" value={draft.photoUrl} onChange={(event) => setDraft({ ...draft, photoUrl: event.target.value })} /></Field><Field className="sm:col-span-2" label={language === 'es' ? 'Comentario' : 'Comment'}><Textarea maxLength={500} value={draft.comment} onChange={(event) => setDraft({ ...draft, comment: event.target.value })} /></Field></div><Button className="mt-5" variant="accent" disabled={pending} onClick={() => void save()}>{pending ? <LoaderCircle className="animate-spin" size={17} /> : <Save size={17} />} {pending ? (language === 'es' ? 'Guardando…' : 'Saving…') : (language === 'es' ? 'Guardar mi resultado' : 'Save my result')}</Button><span className="ml-3 text-sm" aria-live="polite">{saved && <span className="font-semibold text-leaf"><Check className="inline" size={16} /> {language === 'es' ? 'Guardado' : 'Saved'}</span>}{error && <span className="font-semibold text-fruit" role="alert">{error}</span>}</span></Card>
}

function Loading({ language }: { language: Language }) { return <Page narrow><Card className="grid min-h-80 place-items-center" role="status"><p className="flex items-center gap-2 text-sm font-semibold text-soft"><LoaderCircle className="animate-spin" /> {language === 'es' ? 'Cargando sesión…' : 'Loading session…'}</p></Card></Page> }
function Metric({ value, label }: { value: string | number; label: string }) { return <div><strong className="font-display text-2xl">{value}</strong><span className="block text-xs text-soft">{label}</span></div> }
function collaborationStatus(record: Record<string, unknown>, language: Language) { const status = stringFrom(record.status); const labels: Record<string, [string, string]> = { inviting: ['Invitando', 'Inviting'], active: ['Activa', 'Active'], completed: ['Finalizada', 'Completed'], cancelled: ['Cancelada', 'Cancelled'] }; return labels[status]?.[language === 'es' ? 0 : 1] || (language === 'es' ? 'Activa' : 'Active') }
function participantStatus(record: Record<string, unknown>, language: Language) { const status = stringFrom(record.status) || stringFrom(record.invitationStatus); const labels: Record<string, [string, string]> = { invited: ['Invitado/a', 'Invited'], accepted: ['Participando', 'Participating'], declined: ['No participará', 'Declined'], completed: ['Resultado listo', 'Result ready'] }; return labels[status]?.[language === 'es' ? 0 : 1] || status }
function participantUserId(participant: CollaborationParticipant) { const record = asRecord(participant); return stringFrom(record.userId) || stringFrom(asRecord(record.profile).uid) || stringFrom(asRecord(record.user).uid) }
function participantProfile(record: Record<string, unknown>) { const profile = asRecord(record.userSnapshot || record.profile || record.user); const uid = stringFrom(profile.userId) || stringFrom(profile.uid) || stringFrom(record.userId); return { uid, displayName: stringFrom(profile.displayName) || stringFrom(record.displayNameSnapshot) || 'Participante', username: stringFrom(profile.username) || uid.slice(0, 8), avatarUrl: stringFrom(profile.avatarUrl) || stringFrom(record.photoUrlSnapshot) || null } }
function participantResult(participant: CollaborationParticipant) { const record = asRecord(participant); return record.result || record.participantResult || (record.status === 'completed' || record.score !== undefined || record.comment || record.equipment ? record : null) }
function scoreFrom(record: Record<string, unknown>) { const value = record.score ?? record.overallPreference; return typeof value === 'number' && Number.isFinite(value) ? value : null }
function asRecord(value: unknown): Record<string, unknown> { return value && typeof value === 'object' ? value as Record<string, unknown> : {} }
function stringFrom(value: unknown) { return typeof value === 'string' ? value : '' }
function numberText(value: unknown) { return typeof value === 'number' && Number.isFinite(value) ? String(value) : '' }
function optionalNumber(value: string) { const parsed = Number(value); return value.trim() && Number.isFinite(parsed) ? parsed : undefined }
function arrayFrom(value: unknown) { return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [] }
function safeHttpsUrl(value: string) { try { const url = new URL(value); return url.protocol === 'https:' ? url.toString() : '' } catch { return '' } }
function brewParameterLine(parameters: Record<string, unknown>, language: Language) {
  const dose = finiteNumber(parameters.doseG)
  const water = finiteNumber(parameters.waterG)
  const ratio = finiteNumber(parameters.ratio)
  const temperature = finiteNumber(parameters.temperatureC)
  const time = finiteNumber(parameters.brewTimeSeconds)
  return [
    dose !== null ? `${dose} g` : '',
    water !== null ? `${water} g` : '',
    ratio !== null ? `1:${ratio}` : '',
    temperature !== null ? `${temperature} °C` : '',
    time !== null ? `${Math.floor(time / 60)}:${String(Math.round(time % 60)).padStart(2, '0')} min` : '',
    arrayFrom(parameters.pours).length ? `${arrayFrom(parameters.pours).length} ${language === 'es' ? 'vertidos' : 'pours'}` : '',
  ].filter(Boolean).join(' · ')
}
function finiteNumber(value: unknown) { return typeof value === 'number' && Number.isFinite(value) ? value : null }
