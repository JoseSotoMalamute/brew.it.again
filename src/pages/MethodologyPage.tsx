import { BookOpenCheck, Database, FlaskConical, Scale, ShieldCheck } from 'lucide-react'
import { Page } from '@/components/layout/Page'
import { Card } from '@/components/ui/card'
import { useLanguage } from '@/lib/i18n'

const principlesEs = [
  'No confundimos correlación con causalidad.',
  'Mostramos personas y preparaciones por separado.',
  'Mostramos dispersión y no solo promedios.',
  'Distinguimos datos medidos, declarados, calculados y heredados.',
  'Explicamos fórmulas, filtros, supuestos y límites.',
  'Versionamos los métodos y corregimos resultados cuando aparece nueva evidencia.',
  'No tratamos las percepciones subjetivas como errores.',
  'No usamos IA como fuente de conclusiones analíticas.',
  'No ocultamos muestras pequeñas.',
  'No llamamos robusto a un resultado solo por su tamaño.',
]

const principlesEn = [
  'We do not confuse correlation with causation.',
  'We show people and brews separately.',
  'We show dispersion, not just averages.',
  'We distinguish measured, declared, calculated and inherited data.',
  'We explain formulas, filters, assumptions and limits.',
  'We version methods and correct results when new evidence emerges.',
  'We do not treat subjective perceptions as errors.',
  'We do not use AI as a source of analytical conclusions.',
  'We do not hide small samples.',
  'We do not call a result robust solely because of its size.',
]

export function MethodologyPage() {
  const { language } = useLanguage()
  const principles = language === 'es' ? principlesEs : principlesEn

  return (
    <Page
      eyebrow={language === 'es' ? 'Metodología pública' : 'Public methodology'}
      title={language === 'es' ? 'Datos claros para entender cada taza' : 'Clear data to understand each cup'}
      description={
        language === 'es'
          ? 'brew.it.again() aplica criterios de medición, trazabilidad, incertidumbre y reproducibilidad para ayudarte a entender tus preparaciones.'
          : 'brew.it.again() applies measurement, traceability, uncertainty and reproducibility criteria to help you understand your brews.'
      }
    >
      <div className="grid gap-5 lg:grid-cols-[1.05fr_.95fr]">
        <Card className="p-6 md:p-8">
          <p className="text-xs font-extrabold uppercase tracking-[.18em] text-caramel">
            {language === 'es' ? 'Nuestro compromiso' : 'Our commitment'}
          </p>
          <div className="mt-6 grid gap-3">
            {principles.map((principle, index) => (
              <div className="flex gap-3 rounded-xl bg-cream dark:bg-white/5 p-4 text-espresso dark:text-warm" key={principle}>
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-leaf/10 dark:bg-leaf/25 text-xs font-extrabold text-leaf dark:text-[#8AC294]">
                  {index + 1}
                </span>
                <p className="text-sm leading-6">{principle}</p>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="p-6">
            <BookOpenCheck className="text-caramel" />
            <h2 className="mt-4 font-display text-2xl text-espresso dark:text-warm">
              {language === 'es' ? 'Vista clara y vista técnica' : 'Clear view and technical view'}
            </h2>
            <p className="mt-3 text-sm leading-6 text-soft">
              {language === 'es'
                ? 'Primero mostramos una lectura accesible y el próximo paso. Cuando abres el análisis, ves fuente, muestra, método, dispersión, evidencia y limitaciones.'
                : 'We first show an accessible reading and the next step. When you open the analysis, you see source, sample, method, dispersion, evidence and limitations.'}
            </p>
          </Card>

          <Card className="p-6">
            <Scale className="text-leaf" />
            <h2 className="mt-4 font-display text-2xl text-espresso dark:text-warm">Extraction Yield</h2>
            <p className="mt-3 text-sm leading-6 text-soft">
              {language === 'es'
                ? 'Si existen masa de bebida, TDS y dosis seca: EY (%) = masa de bebida × TDS (%) / dosis. TDS se interpreta como porcentaje; si falta una medición, no calculamos EY.'
                : 'If beverage weight, TDS and dry dose exist: EY (%) = beverage weight × TDS (%) / dose. TDS is interpreted as percentage; if any measurement is missing, we do not calculate EY.'}
            </p>
          </Card>

          <Card className="p-6">
            <Database className="text-fruit" />
            <h2 className="mt-4 font-display text-2xl text-espresso dark:text-warm">
              {language === 'es' ? 'Agregación colectiva' : 'Collective aggregation'}
            </h2>
            <p className="mt-3 text-sm leading-6 text-soft">
              {language === 'es'
                ? 'Primero resumimos las preparaciones de cada persona y luego agregamos esos resúmenes. Así, una persona con veinte registros no pesa veinte veces más.'
                : 'We first summarize each person\'s brews and then aggregate those summaries. Thus, a person with twenty entries does not weigh twenty times more.'}
            </p>
          </Card>

          <Card className="p-6">
            <FlaskConical className="text-caramel" />
            <h2 className="mt-4 font-display text-2xl text-espresso dark:text-warm">
              {language === 'es' ? 'Qué significa evidencia' : 'What evidence means'}
            </h2>
            <p className="mt-3 text-sm leading-6 text-soft">
              {language === 'es'
                ? 'Distinguimos observación individual, señal personal, patrón personal y evidencia colectiva. Una muestra grande no es robusta si depende de un usuario, tiene alta dispersión o contextos incomparables.'
                : 'We distinguish individual observation, personal signal, personal pattern and collective evidence. A large sample is not robust if it depends on a single user, has high dispersion or incomparable contexts.'}
            </p>
          </Card>

          <Card className="border-leaf/20 bg-mint/50 dark:bg-leaf/5 p-6">
            <ShieldCheck className="text-leaf" />
            <p className="mt-4 text-sm leading-7 text-soft">
              {language === 'es'
                ? 'brew.it.again() fue creado por un ingeniero físico y entusiasta del café de especialidad con una idea sencilla: dejar de tratar cada preparación como una impresión aislada y comenzar a registrar los cambios de forma comparable.'
                : 'brew.it.again() was created by a physical engineer and specialty coffee enthusiast with a simple idea: stop treating each brew as an isolated impression and start recording changes in a comparable way.'}
            </p>
          </Card>
        </div>
      </div>
    </Page>
  )
}
