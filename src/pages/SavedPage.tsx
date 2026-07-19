import { Bookmark } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/app/AuthProvider'
import { CoffeeCard } from '@/components/coffee/CoffeeCard'
import { Page } from '@/components/layout/Page'
import { Card } from '@/components/ui/card'
import { getSavedCoffeeIds, listCoffees } from '@/services/data'

export function SavedPage() { const {user}=useAuth(); const {data:coffees=[]}=useQuery({queryKey:['coffees'],queryFn:listCoffees}); const {data:ids=[]}=useQuery({queryKey:['saved',user?.uid],queryFn:()=>getSavedCoffeeIds(user!.uid),enabled:!!user}); const saved=coffees.filter(c=>ids.includes(c.id)); return <Page eyebrow="Tu lista" title="Cafés guardados" description="Un lugar simple para recordar lo que quieres probar.">{saved.length?<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{saved.map(c=><CoffeeCard coffee={c} key={c.id}/>)}</div>:<Card className="p-12 text-center"><Bookmark className="mx-auto text-caramel"/><h2 className="mt-5 font-display text-2xl text-espresso">Tu lista está vacía</h2><p className="mt-2 text-soft">Guarda un café desde su ficha para encontrarlo aquí.</p></Card>}</Page> }
