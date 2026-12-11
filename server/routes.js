import {Router} from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import {User, Farmer , MilkEntry , VetRequest } from './models.js'
const r = Router()
const DAY = 24*60*60*1000


const MSG = {
    GREEN : "Healthy milk",
    YELLOW: "Free vet visit booked for your cows tommorow.",
    RED: 'FRee Vet visit booked',
}

const session = (u)=> ({
    token : jwt.sign({id: u._id,role:u.role,phone:u.phone,societyCode:u.societyCode},process.env.JWT_SECRET,{
        expiresIn:process.env.JWT_EXPIRES_IN|| '7d'}),
        name: u.name, role: u.role,
        societyCode:u.societyCode,
})

const auth = (...roles)=>(req,res,next)=>{
    try{
        req.user = jwt.verify(req.headers.authorization?.split(' ')[1],process.env.JWT_SECRET)
        if(!roles.includes(req.user.role))
            throw new Error()
            next()

    }catch{
        res.status(401).json({error: 'Please log in again'})
    }
}

r.post('/auth/register',async(req,res)=>{
    const user = await User.create({
        ...req.body, password: await bcrypt.hash(req.body.password,10)})
        const {name,phone,village,societyCode}=req.body
        if(user.role==='farmer') await Farmer.updateOne({phone},{
            $setOnInsert: {name,village, societyCode}},{upsert:true})
            res.json(session(user))
})
r.post('/auth/login',async(req,res)=>{
    const user= await User.findOne({
        phone: req.body.phone?.trim()})
        if(!user)return res.status(401).json({error: `No account for ${req.body.phone}`})
            if(!(await bcrypt.compare(req.body.password,user.password)))return res.status(401).json({error:"Wrong password !"})
                res.json(session(user))
    
})


r.post('/farmers',auth('society'),
async(req,res)=>{
    res.json(await Farmer.create({...req.body,societyCode: req.user.societyCode}))

})

r.post('/cows',auth('farmer'),async (req,res)=>{
    res.json(await Farmer.updateOne({
        phone:req.user.phone},{$push:{cows: req.body}}))
    })

r.patch('/cows/:tagId',auth('farmer'),async(req,res)=>{
    res.json(await Farmer.updateOne({
        phone: req.user.phone, 'cows.tagId':req.params.tagId},
    {$set: {'cows.$.check':req.body}}
    ))
})


r.get('/farmers/:phone',auth('society','union'),async(req,res)=>{
    const farmer = await Farmer.findOne({
        phone: req.params.phone
    })
    if(!farmer)return res.status(404).json({error:'Farmer not found'})
        const entries = await MilkEntry.find({farmer}).sort('-createdAt').limit(30)
    res.json({farmer,entries})

})

async function saveReading(w,ec,tempC){
    ec=Number(ec)
    const past = await MilkEntry.find({
        farmer:w.farmer,createdAt: {$gte:new Date(Date.now()-14*DAY)}
    })
    const baselineEc=past.length?+(past.reduce((sum,e)=>sum+e.ec,0)/past.length).toFixed(2):ec
    const changePct = Math.round(((ec- baselineEc)/baselineEc)*1000)/10
    const status = w.clots || changePct>20? 'RED': changePct>=10?'YELLOW':'GREEN'
    const entry = await MilkEntry.create({
        farmer: w.farmer , societyCode: w.societyCode,session: w.session,litres:w.litres,
        ec,tempC,baselineEc,changePct,clots:w.clots,status,message:MSG[status],operator:w.operator,
    })
    const open = await VetRequest.findOne({farmer: w.farmer,status :{$in:['booked','visited']}})
    if(status!== 'GREEN'&& !open){
        await VetRequest.create({farmer: w.farmer,milkEntry:entry,level: status})
        console.log(`SMS to ${w.farmer.phone}:${MSG[status]}`)
    }
    return entry
}

let waiting = null
r.post('/milk/start', auth('society'),async(req,res)=>{
    const farmer = await Farmer.findOne({
        phone: req.body.phone
    })
    if(!farmer)return res.status(404).json({error: 'Farmer not found'})
        const w = {...req.body,farmer,operator:req.user.id,societyCode:req.user.societyCode}
    if(req.body.ec) return res.json(await saveReading(w,req.body.ec))
waiting = {...w,res}
    setTimeout(()=>{
        if(waiting?.res!==res)return
        waiting = null
        res.status(408).json({error:'No reading from the cup .Please try again.'})
    },60000)    
})

r.post('/milk', async (req,res)=>{
    if(req.headers['x-api-key']!==process.env.DEVICE_API_KEY)return res.status(401).json({error: 'Bad API Key'})
        if(!waiting)return res.status(409).json({error: 'No farmer selected'})

 const w = waiting
 waiting =  null
 const entry = await saveReading(w,req.body.ec,req.body.tempC)
 w.res.json(entry)
 res.json({status:entry.status})
})

r.get('/milk/me',auth('farmer'),async(req,res)=>{
    const farmer = await Farmer.findOne({phone: req.user.phone})
    const entries = await MilkEntry.find({farmer}).sort('-createdAt').limit(30)
    const vets = await VetRequest.find({farmer}).sort('-createdAt').limit(1)
    res.json({farmer,entries,vet:vets[0]})
})

r.get('/society/today',auth('society'),async(req,res)=>{
    const today = new Date().setHours(0,0,0,0)
    res.json(await MilkEntry.find({
        societyCode: req.user.societyCode,
        createdAt: {$gte: today}}).populate("farmer").sort('-createdAt'))
})

r.post('/union/awareness',auth('union'),async(req,res)=>{
    const farmers = await Farmer.find({
        village: req.body.village
    })
    farmers.forEach((f)=>console.log(`SMS to ${f.phone}: keep your cows healthy!!!! wash hands and udder before milking`))
    res.json({sent: farmers.length})
})

r.get('/union/summary',auth('union','vet'),async(req,res)=>{
    const entries = await MilkEntry.find({createdAt: {$gte: new Date(Date.now()-7*DAY)}}).populate('farmer').sort('createdAt')
    const societies={},villages={},attention= {}
    for( const e of entries){
        const s = (societies[e.societyCode]??={code:e.societyCode,GREEN:0,YELLOW: 0,RED:0,total:0})
        s[e.status]++
        s.total++
        if(e.status==='GREEN')continue
        villages[e.farmer.village]=(villages[e.farmer.village]||0)+1
        attention[e.farmer.phone]??={
            ...e.farmer.toObject(),
            last:entries.filter((x)=>x.farmer.phone===e.farmer.phone).slice(0, 6).map((x)=>x.status),
        
        }
    }
    const vets= await VetRequest.find().populate('farmer').sort('-createdAt').limit(50)
    res.json({
        societies:Object.values(societies),
        attention: Object.values(attention),
        villages: Object.entries(villages).sort((a,b)=>b[1]-a[1]),
        vets,
    })

})


r.patch('/vet/:id',auth('vet','union','farmer'),async(req,res)=>{
    const {withdrawalDays, ...body}=req.body
    if(withdrawalDays>0)body.withdrawalUntil= new Date(Date.now()+withdrawalDays*DAY)
        const vet = await VetRequest.findByIdAndUpdate(req.params.id,body)
    if(body.withdrawalUntil){
        await Farmer.updateOne({_id:vet.farmer,'cows.tagId':body.cowTag},{$set:{'cows.$.withdrawalUntil':body.withdrawalUntil}})
    }
    res.json(vet)
})

r.post('/predict',auth('union','vet','farmer'),async(req,res)=>{
    const ml = await fetch (`${process.env.ML_URL}/predict`,{
        method:'POST',headers:{
            'Content-Type':'application/json'
        },body:JSON.stringify(req.body),
    })
    res.status(ml.status).json(await ml.json())
})

export default r

