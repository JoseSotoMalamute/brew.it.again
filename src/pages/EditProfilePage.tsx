import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input, Textarea } from '@/components/ui/field'
import { normalizeText } from '@/lib/utils'
import { usernameSchema } from '@/lib/validation'
import { savePublicProfileWithUsername } from '@/services/auth'
import type { UserProfile } from '@/types'

export function EditProfilePage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(profile?.displayName || '')
  const [username, setUsername] = useState(profile?.username || '')
  const [bio, setBio] = useState(profile?.bio || '')
  const [region, setRegion] = useState(profile?.region || '')
  const [profileVisibility, setProfileVisibility] = useState<UserProfile['profileVisibility']>(
    profile?.profileVisibility || 'public',
  )
  const [invitationPrivacy, setInvitationPrivacy] = useState<'everyone' | 'followers' | 'friends' | 'nobody'>(
    profile?.invitationPrivacy || 'friends',
  )
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (!profile) return
    setError('')
    const normalizedUsername = normalizeText(username)
    const validation = usernameSchema.safeParse(normalizedUsername)
    if (!validation.success) {
      setError(validation.error.issues[0]?.message || 'Revisa el username.')
      return
    }
    setPending(true)
    try {
      await savePublicProfileWithUsername(profile.uid, profile.username, {
        displayName: name.trim(),
        username: normalizedUsername,
        avatarUrl: profile.avatarUrl,
        bio: bio.trim(),
        region: region.trim() || null,
        commune: profile.commune,
        experienceLevel: profile.experienceLevel,
        profileVisibility,
        invitationPrivacy,
      })
      navigate('/mi-perfil')
    } catch (caught) {
      setError(
        (caught as Error).message === 'username-taken'
          ? 'Ese username ya está ocupado.'
          : 'No pudimos guardar los cambios. Reintenta.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <Page narrow eyebrow="Perfil" title="Edita cómo te ve la comunidad">
      <Card className="p-6 md:p-8">
        <form className="grid gap-5" onSubmit={save}>
          <Field label="Nombre visible">
            <Input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} required />
          </Field>
          <Field label="Username" hint="Minúsculas, números y guion bajo.">
            <Input
              autoCapitalize="none"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              minLength={3}
              maxLength={24}
              required
            />
          </Field>
          <Field label="Región">
            <Input value={region} onChange={(event) => setRegion(event.target.value)} maxLength={50} />
          </Field>
          <Field label="Biografía">
            <Textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={180} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Visibilidad del perfil">
              <select
                className="min-h-11 rounded-xl border border-espresso/15 bg-white px-4 dark:border-white/10 dark:bg-white/5"
                value={profileVisibility}
                onChange={(event) => setProfileVisibility(event.target.value as UserProfile['profileVisibility'])}
              >
                <option value="public">Público</option>
                <option value="limited">Limitado</option>
                <option value="private">Solo amigos</option>
              </select>
            </Field>
            <Field label="Quién puede invitarte">
              <select
                className="min-h-11 rounded-xl border border-espresso/15 bg-white px-4 dark:border-white/10 dark:bg-white/5"
                value={invitationPrivacy}
                onChange={(event) => setInvitationPrivacy(event.target.value as typeof invitationPrivacy)}
              >
                <option value="everyone">Todos</option>
                <option value="followers">Seguidores</option>
                <option value="friends">Amigos</option>
                <option value="nobody">Nadie</option>
              </select>
            </Field>
          </div>
          {error && <p role="alert" className="rounded-xl bg-fruit/10 p-3 text-sm text-fruit">{error}</p>}
          <Button disabled={pending}>{pending ? 'Guardando…' : 'Guardar cambios'}</Button>
        </form>
      </Card>
    </Page>
  )
}
