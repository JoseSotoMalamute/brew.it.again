import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { CoffeeCard } from '@/components/coffee/CoffeeCard'
import { Page } from '@/components/layout/Page'
import { listCoffees } from '@/services/data'
export function RoasterPage(){const {roasterId}=useParams();const {data=[]}=useQuery({queryKey:['coffees'],queryFn:listCoffees});const coffees=data.filter(c=>c.roasterId===roasterId);return <Page eyebrow="Tostador" title={coffees[0]?.roasterName||'Tostador'} description="Cafés activos de este tostador."><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{coffees.map(c=><CoffeeCard coffee={c} key={c.id}/>)}</div></Page>}
