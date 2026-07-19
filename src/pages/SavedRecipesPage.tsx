import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/app/AuthProvider'
import { Page } from '@/components/layout/Page'
import { Card } from '@/components/ui/card'
import { RecipeCard } from '@/features/recipes/RecipeCard'
import { listRecipes, listSavedRecipeIds } from '@/features/recipes/repository'
export function SavedRecipesPage(){const{user}=useAuth();const{data:ids=[]}=useQuery({queryKey:['saved-recipes',user?.uid],queryFn:()=>listSavedRecipeIds(user!.uid),enabled:!!user});const{data:recipes=[]}=useQuery({queryKey:['recipes','public'],queryFn:()=>listRecipes({visibility:'public',take:40})});const saved=recipes.filter(item=>ids.includes(item.id));return <Page eyebrow="brew.it.again()" title="Recetas guardadas" description="Recetas compartidas que quieres preparar o consultar más adelante.">{saved.length?<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{saved.map(recipe=><RecipeCard recipe={recipe} key={recipe.id}/>)}</div>:<Card className="p-10 text-center text-soft">Todavía no guardaste recetas.</Card>}</Page>}
