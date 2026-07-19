import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { Page } from '@/components/layout/Page'
import { Card } from '@/components/ui/card'
import { recipeLineage } from '@/features/recipes'
import { RecipeCard } from '@/features/recipes/RecipeCard'
import { getRecipe, listRecipeVariants } from '@/features/recipes/repository'
export function RecipeVariantsPage(){const{recipeId=''}=useParams();const{data:recipe}=useQuery({queryKey:['recipe',recipeId],queryFn:()=>getRecipe(recipeId)});const{data:variants=[]}=useQuery({queryKey:['recipe-variants',recipe?.rootRecipeId],queryFn:()=>listRecipeVariants(recipe!.rootRecipeId),enabled:!!recipe});const lineage=recipe?recipeLineage(recipe,[recipe,...variants.filter(item=>item.id!==recipe.id)]):[];return <Page eyebrow="Linaje" title="Variantes de la receta" description="Cada variante conserva su receta raíz, receta padre y versión de origen. El árbol se reconstruye desde referencias.">{lineage.length?<div className="grid gap-3">{lineage.map(({recipe:item,depth})=><div key={item.id} style={{marginLeft:`${Math.min(depth,4)*1.25}rem`}}><RecipeCard recipe={item}/></div>)}</div>:<Card className="p-8 text-center text-soft">Esta receta aún no tiene variantes.</Card>}</Page>}
