import { useEffect,useState } from "react";
import {toast} from 'sonner'
import {QuickForm,Section,StatusBadge} from '@/components/Shell'
import {api} from '@/lib/api'

const VISIT=[['cowTag','Cow ear tag'],['cmt','CMT result (0/T/1/2/3)'],['withdrawalDays','Antibiotic keep milk aside (days)'],['notes','Notes']]


export default function Vet(){

    const [vets,setVets]=useState([])
    const load=()=>api('/union/summary').then((d)=>setVets(d.vets.filter((v)=>
    ['booked','visited'].includes(v.status))))
    useEffect(()=>{load() },[])
    const save=(id,visit)=>api(`/vet/${id}`,{...visit,status:'treated'},'PATCH').then(()=>{toast.success('Visit saved.Farmer and society  are informed');
    load()})
    return (
        <Section title="Visits to do" desc="Booked from milk products.Do a CMT test to find the cow and quarter , the record it.">
            {!vets.length && 
            <p className="text-muted-foreground">
                No vists pending </p>}
                <div className="grid gap-4 md:grid-cols-2">
            {vets.map((v)=>(<div key={v._id} className="space-y-3 rounded-lg border p-4">
                <div className="flex justify-between"><p className="font-semi bold">
                    {v.farmer.name}.{v.farmer.village}</p><Statusbadge status={v.level} />

                    </div><p className="text-sm text-muted-foregoundv">
                        {v.farmer.phone}.{v.farmer.cows.map((c)=>`${c.name}`).join(', ')}</p>
                        <QuickForm fields={VISIT}  button ="Save visit" onSubmit={(visit)=>saved(v._id,visit)}/>
            </div>
    ))}
    </div>
    </Section>
)
}
