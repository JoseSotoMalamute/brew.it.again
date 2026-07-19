import { zodResolver } from '@hookform/resolvers/zod'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { Check, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '@/app/AuthProvider'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input, Textarea } from '@/components/ui/field'
import { db } from '@/firebase/client'
import { normalizeText } from '@/lib/utils'
import { onboardingSchema } from '@/lib/validation'
import { useLanguage } from '@/lib/i18n'
import { savePublicProfileWithUsername } from '@/services/auth'
import { readPendingInvitationToken } from '@/features/social/utils'

type Values = z.infer<typeof onboardingSchema>

const methods = ['V60', 'AeroPress', 'Chemex', 'Prensa francesa', 'Espresso', 'Moka', 'Kalita', 'Clever', 'Cold brew', 'Otro']

const familiesEs = ['Frutal', 'Cítrico', 'Floral', 'Chocolate', 'Caramelo', 'Frutos secos', 'Especias', 'Tropical', 'Vinoso', 'Fermentado', 'Tradicional']
const familiesEn = ['Fruity', 'Citrus', 'Floral', 'Chocolate', 'Caramel', 'Nuts', 'Spices', 'Tropical', 'Winey', 'Fermented', 'Traditional']

const dimensionsEs = ['Dulzor', 'Acidez', 'Cuerpo', 'Intensidad', 'Fermentación']
const dimensionsEn = ['Sweetness', 'Acidity', 'Body', 'Intensity', 'Fermentation']

export function OnboardingPage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const { language } = useLanguage()
  const [step, setStep] = useState(1)
  const [selectedFamilies, setSelectedFamilies] = useState<string[]>([])
  const [sensory, setSensory] = useState([3, 3, 3, 3, 2])
  const [serverError, setServerError] = useState('')

  const experienceOptions = language === 'es'
    ? ['Estoy comenzando', 'Aficionado', 'Entusiasta', 'Avanzado', 'Profesional']
    : ['Getting started', 'Amateur', 'Enthusiast', 'Advanced', 'Professional']

  const families = language === 'es' ? familiesEs : familiesEn
  const dimensions = language === 'es' ? dimensionsEs : dimensionsEn

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      displayName: profile?.displayName || user?.displayName || '',
      username: profile?.username || '',
      region: profile?.region || '',
      commune: profile?.commune || '',
      bio: profile?.bio || '',
      experienceLevel: profile?.experienceLevel || (language === 'es' ? 'Estoy comenzando' : 'Getting started'),
      methods: [],
    },
  })

  const selectedMethods = useWatch({ control, name: 'methods' }) || []

  async function submit(values: Values) {
    if (!user) return
    setServerError('')
    const normalized = normalizeText(values.username)
    const now = serverTimestamp()
    const { methods: selectedMethodsValue, ...publicValues } = values
    try {
      await savePublicProfileWithUsername(user.uid, profile?.username, {
        ...publicValues,
        username: normalized,
        region: publicValues.region || null,
        commune: publicValues.commune || null,
        avatarUrl: user.photoURL,
        onboardingCompleted: true,
      })
      await setDoc(
        doc(db, 'userPreferences', user.uid),
        {
          methods: selectedMethodsValue,
          favoriteFamilies: selectedFamilies,
          sweetness: sensory[0],
          acidity: sensory[1],
          body: sensory[2],
          intensity: sensory[3],
          fermentation: sensory[4],
          updatedAt: now,
        },
        { merge: true },
      )
      const pendingInvite = readPendingInvitationToken()
      navigate(pendingInvite ? `/invite/${pendingInvite.token}` : '/inicio')
    } catch (error) {
      setServerError(
        (error as Error).message === 'username-taken'
          ? language === 'es'
            ? 'Ese username ya está ocupado. Prueba una variante.'
            : 'That username is already taken. Try a variation.'
          : language === 'es'
            ? 'No pudimos guardar el perfil. Reintenta.'
            : 'We could not save your profile. Try again.',
      )
      setStep(1)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:py-16">
      <div className="mb-8 flex items-center gap-3">
        <span className="font-display text-2xl font-semibold text-espresso dark:text-warm">
          {language === 'es' ? 'Tu perfil' : 'Your profile'}
        </span>
        <span className="h-px flex-1 bg-espresso/10 dark:bg-white/10" />
        <span className="text-sm text-soft">
          {language === 'es' ? `Paso ${step} de 3` : `Step ${step} of 3`}
        </span>
      </div>
      <form onSubmit={handleSubmit(submit)}>
        <Card className="p-6 md:p-9">
          {step === 1 && (
            <div className="grid gap-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-caramel">
                  {language === 'es' ? 'Lo esencial' : 'The essentials'}
                </p>
                <h1 className="mt-2 font-display text-4xl font-semibold text-espresso dark:text-warm">
                  {language === 'es' ? '¿Cómo te presentamos?' : 'How should we present you?'}
                </h1>
              </div>
              <Field
                label={language === 'es' ? 'Nombre visible' : 'Display name'}
                error={errors.displayName?.message}
              >
                <Input {...register('displayName')} />
              </Field>
              <Field
                label="Username"
                hint={
                  language === 'es'
                    ? 'Será parte de tu perfil público. Solo minúsculas, números y _.'
                    : 'Will be part of your public profile. Only lowercase, numbers and _.'
                }
                error={errors.username?.message}
              >
                <Input autoCapitalize="none" {...register('username')} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={language === 'es' ? 'Región' : 'Region/State'}>
                  <Input {...register('region')} placeholder="Ej. Valparaíso" />
                </Field>
                <Field label={language === 'es' ? 'Comuna (opcional)' : 'City/Commune (optional)'}>
                  <Input {...register('commune')} />
                </Field>
              </div>
              <Field
                label={language === 'es' ? 'Biografía breve' : 'Short bio'}
                error={errors.bio?.message}
              >
                <Textarea
                  maxLength={180}
                  {...register('bio')}
                  placeholder={language === 'es' ? 'Cuéntanos cómo llegaste al café…' : 'Tell us how you got into coffee…'}
                />
              </Field>
              <Field label={language === 'es' ? 'Nivel de experiencia' : 'Experience level'}>
                <select
                  className="min-h-11 rounded-xl border border-espresso/15 dark:border-white/10 bg-white dark:bg-[#1C1C19] px-4 text-espresso dark:text-warm"
                  {...register('experienceLevel')}
                >
                  {experienceOptions.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </Field>
              {serverError && (
                <p role="alert" className="rounded-xl bg-fruit/10 p-3 text-sm text-fruit">
                  {serverError}
                </p>
              )}
            </div>
          )}

          {step === 2 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-caramel">
                {language === 'es' ? 'Tu ritual' : 'Your ritual'}
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold text-espresso dark:text-warm">
                {language === 'es' ? '¿Cómo preparas café?' : 'How do you brew coffee?'}
              </h1>
              <p className="mt-3 text-soft">
                {language === 'es' ? 'Elige al menos un método. Podrás cambiarlo después.' : 'Choose at least one method. You can change it later.'}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                {methods.map((item) => {
                  const active = selectedMethods.includes(item)
                  return (
                    <button
                      type="button"
                      aria-pressed={active}
                      key={item}
                      onClick={() =>
                        setValue(
                          'methods',
                          active ? selectedMethods.filter((v) => v !== item) : [...selectedMethods, item],
                          { shouldValidate: true }
                        )
                      }
                      className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition ${
                        active
                          ? 'border-leaf bg-leaf text-white'
                          : 'border-espresso/15 dark:border-white/10 bg-white dark:bg-white/5 text-ink dark:text-warm hover:bg-espresso/5 dark:hover:bg-white/10'
                      }`}
                    >
                      {active && <Check className="mr-1 inline" size={15} />} {item}
                    </button>
                  )
                })}
              </div>
              {errors.methods && <p className="mt-3 text-sm text-fruit">{errors.methods.message}</p>}
            </div>
          )}

          {step === 3 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-caramel">
                {language === 'es' ? 'Punto de partida' : 'Starting point'}
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold text-espresso dark:text-warm">
                {language === 'es' ? '¿Qué perfiles disfrutas?' : 'What flavor profiles do you enjoy?'}
              </h1>
              <div className="mt-7 grid gap-4">
                {dimensions.map((label, index) => (
                  <label className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3 text-sm" key={label}>
                    <span>{label}</span>
                    <input
                      aria-label={label}
                      type="range"
                      min={index === 4 ? 0 : 1}
                      max="5"
                      step="0.5"
                      value={sensory[index]}
                      onChange={(e) =>
                        setSensory((old) => old.map((value, i) => (i === index ? Number(e.target.value) : value)))
                      }
                    />
                    <strong>{Number(sensory[index]).toFixed(1)}</strong>
                  </label>
                ))}
              </div>
              <p className="mt-8 text-sm font-semibold">{language === 'es' ? 'Familias favoritas' : 'Favorite families'}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {families.map((item) => (
                  <button
                    type="button"
                    key={item}
                    aria-pressed={selectedFamilies.includes(item)}
                    onClick={() =>
                      setSelectedFamilies((old) =>
                        old.includes(item) ? old.filter((v) => v !== item) : [...old, item]
                      )
                    }
                    className={`rounded-full px-3 py-2 text-xs transition ${
                      selectedFamilies.includes(item)
                        ? 'bg-fruit text-white'
                        : 'bg-cream dark:bg-white/10 text-soft dark:text-warm/80'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-9 flex items-center border-t border-espresso/10 dark:border-white/10 pt-6">
            {step > 1 && (
              <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}>
                {language === 'es' ? 'Atrás' : 'Back'}
              </Button>
            )}
            <Button
              type={step === 3 ? 'submit' : 'button'}
              className="ml-auto"
              onClick={() => step < 3 && setStep(step + 1)}
              disabled={isSubmitting}
            >
              {step === 3 ? (
                isSubmitting ? (
                  language === 'es' ? 'Guardando…' : 'Saving...'
                ) : (
                  language === 'es' ? 'Terminar' : 'Finish'
                )
              ) : (
                <>
                  {language === 'es' ? 'Continuar' : 'Continue'} <ChevronRight size={16} />
                </>
              )}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  )
}
