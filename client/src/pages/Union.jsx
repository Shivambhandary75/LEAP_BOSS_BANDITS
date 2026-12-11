import {useEffect, useState} from 'react'
import {Building2,MapPin,Milk,Stethoscope,Users} from 'lucide-react'
import {toast} from 'sonner'
import {Badge} from '@/components/ui/badge'
import {Button} from '@/components/ui/button'
import {Dot,Section,SimpleTable,Stat,StatusBadge} from '@/components/Shell'

import FarmerSheet from '@/components/FarmerSheet'
import {api,day,STATUS} from '@/lib/api'


export default function Union(){
    const [data,setData]=useState(null)
    const [phone,setPhone]=useState(null)
    const load = ()=>api('/union/summary').then(setData)
    useEffect(()=>{
        load()
        const timer=setInterval(load,5000)
        return () => clearInterval(timer)

    },[])
    if (!data) return null
    const { societies , attention,villages,vets}=data
    const sendTips=(village)=>api('/union/awareness',{village}).then
    ((r)=>toast).success(`care tips sent to ${r.sent} farmers in ${village}`)

    return (
        <>
        
        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <Stat label ="Societies" value={societies.length} icons={Building2}/>
        <Stat label="Deliveries (7 days)"value ={societies.reduce((sum,s)=>sum+s.total,0)} icon={Milk}/>
        <Stat label="Open vet visits" value={vets.filter((v)=>v.status !== 'treated').length}icon={Stethoscope}/>    
        
        </div>
        <div className='grid gap-6 lg:grid-cols-3'>
            <Section title ="Societies" desc="Milk health in the last 7 days" className="lg:col-span-2">
                <SimpleTable head={['Society','Green/Yellow/Red','Healthy','Deliveries']}
                 rows={societies.map((s)=>[s.code, <Mix s={s}/>,`${Math.round((s.GREEN/s.total)*100)}%`,s.total])}
                />
                 </Section>
            <Section title="Hotspot villages"desc = "Early signs in the last 7 days">


                {villages.map (([village,count])=>(
                    <div key ={village}
                    className='flex justify-between border-b py-2 last:border-0'>
                        <span className='flex items-center gap-2'>
                            <MapPin className="size-4 text-red-600"/>{village}

                        </span>
                        <span className='flex items-center gap-2'>
                            <Badge variant='="secondary'>{count}</Badge>
                            <Button size='sm' variant='outline' onClick={()=> sendTips(village)}>
                                send tips
                            </Button>

                        </span>
                    </div>
                ))}
            </Section>
        </div>
        
        <Section title = "Farmer needing attention">
            <SimpleTable
                head={['Farmer','Village','Phone','Last results','']}
                rows={attention.map((f)=>[ f.name,f.village.f.phone,
                    <div className='flex gap-1'>
                        {f.last.map((s,i)=><Dot key={i} status={s}/>)}
                    </div>,
                    <Button size="sm" variant='outline' onClick={()=>setPhone(f.phone)}
                    >View</Button>
                ])}
                />
        </Section>
        <Section title="Vet requests" desc="Free visits by 1962 Mobile Veterinary Units">
            <SimpleTable
            head={['Date','Farmer','Village','Phone','Level','Status','Vet found']}
            rows={vets.map((v)=>[
                day(v.createdAt),v.farmer.name,v.farmer.village,v.farmer.phone,
                <StatusBadge status ={v.level}/>,
                <Badge variant='outline' className="capitalize">
                    {v.status==='self'?'home care': v.status}
                </Badge>,
                v.cowTag && `Cow ${v.cowTag}.CMT ${v.cmt}`,
            ])}
            />
        </Section>
    
        {phone && <FarmerSheet key={phone} phone={phone} onClose={()=>setPhone(null)}/>}
    </>  
    )


}

const Mix=({ s })=>(
    <div className='="fle h-3 w-40 overflow-hidden rounded-full bg-muted'>
        {['GREEN','YELLOW','RED'].map((k)=><div key={k} className={STATUS[k].color} style={{width:`${(s[k]/s.total)*100}%`}}/>)}
    </div>
)