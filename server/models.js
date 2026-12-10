import mongoose from 'mongoose'
const {Schema , model}=mongoose
const ref = (name)=>({type:Schema.Types.ObjectId,ref: name })

export const User = model ('User', new Schema({
    name: String , 
    phone: {type: String,unique:true},
    password: String,
    role: {type: String , enum: ['farmer','society','union','vet']},
    societyCode: String,

}))
export const Farmer = model ('Farmer',
    new Schema ({
        name: String,
        phone: {type: String , unique: true},
        village : String , 
        societyCode: String,
        cows: [{tagId: String , name : String,check: Object,withdrawalUntil: Date}],
        consent: {type: Boolean, default: true},
    })
)
export const MilkEntry= model('MilkEntry',new Schema({
    farmer: ref('Farmer'),
    societyCode: String,
    session: String,
    litres: Number,
    ec: Number,
    tempC: Number,
    baselineEc: Number,
    changePct: Number,
    clots: Boolean,
    status: String,
    message: String,
    operator: ref('User'),
    createdAt: {type: Date, default: Date.now},
}))
export const VetRequest = model('VetRequest',new Schema({
    farmer : ref('Farmer'),
    milkEntry: ref('MilkEntry'),
    level: String,
    status: {type: String, default: 'booked'},
    cowTag : String,
    cmt: String,
    withdrawalUntil: Date,
    notes: String,
},
{timestamps: true}
))