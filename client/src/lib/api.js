export async function api(path,body,method=body?'POST':'GET'){
    const user = JSON.parse(sessionStorage.getItem('user')||'null')
    const res = await fetch (import.meta.env.VITE_API_URL+path,{
        method,
        headers: {
            'Content-Type':'application/json',Authorization:`Bearer ${user?.token}`},
            body: body && JSON.stringify(body),
    })
    const data = await res.json()
    if(res.status ===401 && user){
        sessionStorage.removeItem('user');
        location.reload() }
        if(!res.ok)throw new Error (data.error)
            return data

}

export const STATUS = {
    GREEN: {lablel: 'Healthy milk',kn:"Arogya halu",color:'bg-green-600',hint:'Milk accepted'},
    YELLOW: {label:'Possible hidden mastitis',kn: 'Uchita pashuvedya beti' , color:'bg-amber-500',hint: 'Milk accept. free vet visit booked'},
    RED: {
        label:"Mastitis signs",kn: "Pashuvidya barute" , color:'bg-red-600',hint:'keep this milk aside vet sent quickly'
    },

}

export const BONUS_PER_LITRE=0.5

export const mlInput=(e0)=>e?{
    milk_ec_ms_cm:e.ec,
    ec_quarter_ratio:1+e.changePct /100,
    milk_clots_flakes:e.clots? 1:0 }: { }

    export const COW_CHECK=[
        ['days_in_milk','Days sice calving'],['body_temp_c','Body Temperature C'],[
        
        ]
    ]

    export const day = (d)=> new Date(d).toLocaleDateString('en-IN', {day:'numeric',month:'short'})
    export const time = (d)=>new Date(d).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})