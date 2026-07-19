import { Play, RotateCcw } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { Page } from '@/components/layout/Page'
import { buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { stepsOf } from '@/features/recipes'
import { getRecipe, getRecipeVersion } from '@/features/recipes/repository'
export function RecipeVersionPage(){const{recipeId='',versionId=''}=useParams();const{data:recipe}=useQuery({queryKey:['recipe',recipeId],queryFn:()=>getRecipe(recipeId)});const{data:version}=useQuery({queryKey:['recipe-version',versionId],queryFn:()=>getRecipeVersion(versionId)});return <Page eyebrow="Versión inmutable" title={`${recipe?.title||'Receta'} · v${version?.versionLabel||version?.versionNumber||'—'}`} description={version?.changeSummary}>{version?<Card className="p-6"><div className="grid gap-2">{stepsOf(version).map(step=><div className="rounded-xl bg-cream p-3" key={step.id}><strong>{step.order}. {step.title}</strong><p className="text-sm text-soft">{step.instruction}</p></div>)}</div><div className="mt-5 flex flex-wrap gap-2"><Link className={buttonVariants({variant:'accent'})} to={`/preparar/receta/${version.id}`}><Play size={16}/> Preparar esta versión</Link><Link className={buttonVariants({variant:'outline'})} to={`/recetas/nueva?recipe=${recipeId}&version=${version.id}`}><RotateCcw size={16}/> Restaurar como nueva versión</Link></div></Card>:<Card className="p-8">Versión no encontrada.</Card>}</Page>}
