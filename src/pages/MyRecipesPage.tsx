import { Plus } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { RecipeCard } from '@/features/recipes/RecipeCard'
import { listRecipes } from '@/features/recipes/repository'
import type { RecipeStatus } from '@/types'
import { useLanguage } from '@/lib/i18n'

const tabs: Array<{ label: string; status?: RecipeStatus }> = [
  { label: 'Todas' },
  { label: 'En desarrollo', status: 'draft' },
  { label: 'Experimentales', status: 'experimental' },
  { label: 'Candidatas', status: 'candidate' },
  { label: 'Estables', status: 'stable' },
  { label: 'Archivadas', status: 'archived' },
]

export function MyRecipesPage() {
  const { user } = useAuth()
  const { language, t } = useLanguage()
  const [status, setStatus] = useState<RecipeStatus | undefined>()

  const { data: recipes = [] } = useQuery({
    queryKey: ['recipes', 'mine', user?.uid, status],
    queryFn: () => listRecipes({ authorId: user!.uid, status, take: 40 }),
    enabled: !!user,
  })

  const tabTranslations: Record<string, string> = {
    'Todas': language === 'es' ? 'Todas' : 'All',
    'En desarrollo': language === 'es' ? 'En desarrollo' : 'Draft',
    'Experimentales': language === 'es' ? 'Experimentales' : 'Experimental',
    'Candidatas': language === 'es' ? 'Candidatas' : 'Candidate',
    'Estables': language === 'es' ? 'Estables' : 'Stable',
    'Archivadas': language === 'es' ? 'Archivadas' : 'Archived',
  }

  return (
    <Page
      eyebrow="brew.it.again()"
      title={t('myRecipes.title')}
      description={t('myRecipes.desc')}
      action={
        <Link className={buttonVariants({ variant: 'accent' })} to="/recetas/nueva">
          <Plus size={16} /> {t('myRecipes.newRecipe')}
        </Link>
      }
    >
      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map((tab) => (
          <button
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition ${
              status === tab.status
                ? 'bg-espresso dark:bg-warm text-white dark:text-[#151515]'
                : 'bg-espresso/5 dark:bg-white/5 text-soft dark:text-warm/80 hover:bg-espresso/10 dark:hover:bg-white/10'
            }`}
            key={tab.label}
            onClick={() => setStatus(tab.status)}
          >
            {tabTranslations[tab.label] || tab.label}
          </button>
        ))}
      </div>
      {recipes.length ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((recipe) => (
            <RecipeCard recipe={recipe} key={recipe.id} />
          ))}
        </div>
      ) : (
        <Card className="mt-6 p-10 text-center text-soft">
          {language === 'es' ? 'No hay recetas en esta sección.' : 'No recipes in this section.'}
        </Card>
      )}
    </Page>
  )
}
