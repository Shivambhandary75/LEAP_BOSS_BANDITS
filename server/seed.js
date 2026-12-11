import 'dotenv/config'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { User, Farmer, MilkEntry, VetRequest } from './models.js'

const DAYS = 30
const FARMERS_PER_SOCIETY = [25, 45]
const COWS_PER_FARMER = [1, 6]
const PASSWORD = '1234'
const DAY = 24 * 60 * 60 * 1000
const MSG = { GREEN: 'Healthy milk', YELLOW: 'Free vet visit booked for your cows tomorrow.', RED: 'Free vet visit booked' }

const DISTRICTS = {
  Mysuru:         { MYS01: ['Hebbal', 'Bogadi', 'Yelwal'], MYS02: ['Bilikere', 'Gavadagere', 'Hanagodu'], MYS03: ['Hullahalli', 'Kalale', 'Debur'] },
  Mandya:         { MDY01: ['Keragodu', 'Koppa', 'Besagarahalli'], MDY02: ['Bharathinagar', 'Kestur', 'Chamanahalli'], MDY03: ['Halagur', 'Kirugavalu', 'Bandur'] },
  Hassan:         { HSN01: ['Belur', 'Gorur', 'Shanthigrama'], HSN02: ['Banavara', 'Gandasi', 'Javagal'], HSN03: ['Hirisave', 'Nuggehalli', 'Udayapura'] },
  Tumakuru:       { TMK01: ['Gubbi', 'Kunigal', 'Hebbur'], TMK02: ['Honnavalli', 'Kibbanahalli', 'Nonavinakere'], TMK03: ['Bukkapatna', 'Kallambella', 'Tavarekere'] },
  Chamarajanagar: { CHN01: ['Yelandur', 'Hanur', 'Santhemarahalli'], CHN02: ['Begur', 'Terakanambi', 'Hangala'] },
  Kolar:          { KLR01: ['Nangali', 'Avani', 'Byrakur'], KLR02: ['Masti', 'Lakkur', 'Tekal'] },
  Chikkaballapur: { CBP01: ['Kaiwara', 'Murugamalla', 'Ambajidurga'], CBP02: ['Manchenahalli', 'Vidurashwatha', 'Thondebhavi'] },
  Ramanagara:     { RMN01: ['Kudur', 'Solur', 'Tippasandra'], RMN02: ['Sathanur', 'Harohalli', 'Kodihalli'] },
}
const HOTSPOTS = ['Keragodu', 'Gubbi', 'Kaiwara', 'Begur']

const FIRST = ['Suresh', 'Manjunath', 'Basavaraj', 'Shivakumar', 'Nagaraj', 'Mahadevappa', 'Prakash', 'Ravi', 'Mallesh',
  'Chandrashekar', 'Puttaswamy', 'Lokesh', 'Girish', 'Venkatesh', 'Shankar', 'Thimmaiah', 'Devaraj', 'Harish', 'Santosh',
  'Mohan', 'Rajesh', 'Umesh', 'Krishna', 'Siddappa', 'Chikkanna', 'Kariyappa', 'Halappa', 'Ningappa', 'Somashekar', 'Jagadish',
  'Lakshmamma', 'Gowramma', 'Savitha', 'Shobha', 'Renuka', 'Sharada', 'Jayamma', 'Bhagya', 'Roopa', 'Sunitha', 'Parvathi',
  'Nagamma', 'Kamala', 'Shanthamma', 'Geetha', 'Manjula', 'Pushpa', 'Rathna', 'Sowmya', 'Yashoda']
const LAST = ['Gowda', 'Naik', 'Shetty', 'Hegde', 'Patil', 'Reddy', 'Swamy', 'Murthy', 'Rao', 'Kumar', 'Prasad', 'Achar',
  'Nayaka', 'Bhat', 'Kulkarni', 'Raju', 'Setty', 'Appaji', 'Hosamani', 'Biradar']
const COWS = ['Gowri', 'Lakshmi', 'Kaveri', 'Nandini', 'Ganga', 'Tunga', 'Bhadra', 'Kamadhenu', 'Sundari', 'Kapila',
  'Hemavathi', 'Sharavathi', 'Malli', 'Sampige', 'Ratna', 'Chinni', 'Bili', 'Kempi', 'Kariya', 'Ganga-2', 'Yamuna',
  'Godavari', 'Kalyani', 'Mallige', 'Tulasi']
const NOTES = ['Front-left quarter hard, antibiotic course started', 'Mild case, milk out fully 3 times a day',
  'Small teat injury, cleaned and dressed', 'Fever 39.8 C, injection given', 'Advised teat dip after every milking',
  'Rear-right quarter swollen, intramammary tube given', 'Shed floor wet, advised dry bedding', 'CMT positive in one quarter, treated']

const HEALTHY = {
  days_in_milk: [20, 250], body_temp_c: [38.3, 38.9], udder_swelling: 0, udder_heat_pain: 0, milk_clots_flakes: 0,
  yield_change_pct: [-5, 2], rumination_min: [440, 500], activity_steps: [2700, 3500], ambient_temp_c: [24, 30], humidity_pct: [50, 70],
}
const CONDITIONS = {
  healthy: {},
  heat_stress: { body_temp_c: [39.1, 39.6], rumination_min: [380, 420], activity_steps: [2400, 2800], yield_change_pct: [-15, -9], ambient_temp_c: [34, 38], humidity_pct: [50, 60] },
  late_lactation: { days_in_milk: [300, 360] },
  estrus: { activity_steps: [5200, 6500], restlessness_score: 2, lying_time_hr: [8.5, 9.5], body_temp_c: [38.8, 39.1], yield_change_pct: [-10, -5] },
  digestive_upset: { rumination_min: [300, 360], yield_change_pct: [-18, -11], water_intake_l: [48, 58], appetite_normal: 0, appetite_reduced: 1 },
  fever: { body_temp_c: [39.8, 40.5], activity_steps: [2000, 2400], rumination_min: [360, 400], yield_change_pct: [-14, -9], appetite_normal: 0, appetite_reduced: 1 },
  subclinical: { ec_quarter_ratio: [1.18, 1.3], yield_change_pct: [-8, -3], rumination_min: [420, 450] },
  clinical: {
    body_temp_c: [39.2, 39.8], udder_swelling: 2, udder_hardness: 1, udder_heat_pain: 1, milk_clots_flakes: 1, quarters_high_ec: 1,
    kicks_during_milking: 1, yield_change_pct: [-40, -25], rumination_min: [360, 400], ec_quarter_ratio: [1.4, 1.6], appetite_normal: 0, appetite_reduced: 1,
  },
}
const OTHER_CONDITIONS = [['healthy', 0.62], ['heat_stress', 0.12], ['late_lactation', 0.1], ['estrus', 0.06], ['digestive_upset', 0.06], ['fever', 0.04]]

let s = 42
const rand = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296
const between = (a, b) => a + rand() * (b - a)
const int = (a, b) => Math.floor(between(a, b + 1))
const pick = (list) => list[Math.floor(rand() * list.length)]
const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d
const id = () => new mongoose.Types.ObjectId()
const person = () => `${pick(FIRST)} ${pick(LAST)}`
const weighted = (list) => { let r = rand(); for (const [k, w] of list) if ((r -= w) < 0) return k; return list[0][0] }
const value = (v) => {
  if (!Array.isArray(v)) return v
  const m = Math.max(Math.abs(v[0]), Math.abs(v[1]))
  return round(between(v[0], v[1]), m >= 50 ? 0 : m < 2 ? 2 : 1)
}
const healthCheck = (condition, previousCases) => {
  const check = {}
  for (const [k, v] of Object.entries({ ...HEALTHY, ...CONDITIONS[condition] })) check[k] = value(v)
  check.previous_mastitis_cases = previousCases
  return check
}

const used = new Set(['9000000001', '9000000002', '9000000003', '9000000006'])
const next = { society: 100, vet: 200, union: 300 }
const staffPhone = (kind) => String(9000000000 + ++next[kind])
const mobile = () => {
  let p
  do p = String(int(6, 9)) + String(int(0, 999999999)).padStart(9, '0'); while (used.has(p))
  used.add(p)
  return p
}

await mongoose.connect(process.env.MONGO_URI)
console.log('Clearing old data...')
await Promise.all([User, Farmer, MilkEntry, VetRequest].map((m) => m.deleteMany({})))
const password = await bcrypt.hash(PASSWORD, 10)

const users = [{ name: 'State Milk Union', phone: '9000000002', role: 'union' }]
const logins = []
const societies = []
for (const [district, codes] of Object.entries(DISTRICTS)) {
  const union = { name: `${district} District Union`, phone: staffPhone('union'), role: 'union' }
  const vetA = { name: district === 'Mysuru' ? 'Dr. Kavya (1962)' : `Dr. ${person()} (1962)`, phone: district === 'Mysuru' ? '9000000006' : staffPhone('vet'), role: 'vet' }
  const vetB = { name: `Dr. ${person()} (1962)`, phone: staffPhone('vet'), role: 'vet' }
  users.push(union, vetA, vetB)
  logins.push({ who: `${district} union + vets`, phones: [union.phone, vetA.phone, vetB.phone].join(', ') })

  for (const [code, villages] of Object.entries(codes)) {
    const morning = { _id: id(), name: `${person()} (${code} morning)`, phone: code === 'MYS01' ? '9000000001' : staffPhone('society'), role: 'society', societyCode: code }
    const evening = { _id: id(), name: `${person()} (${code} evening)`, phone: staffPhone('society'), role: 'society', societyCode: code }
    users.push(morning, evening)
    societies.push({ code, district, villages, operators: { morning: morning._id, evening: evening._id } })
    logins.push({ who: `${code} society operators`, phones: `${morning.phone}, ${evening.phone}` })
  }
}

const farmers = []
for (const soc of societies) {
  const count = int(...FARMERS_PER_SOCIETY)
  for (let i = 0; i < count; i++) {
    const demo = soc.code === 'MYS01' && i === 0
    const village = soc.villages[i % soc.villages.length]
    const start = int(0, COWS.length - 1)
    const cows = Array.from({ length: demo ? 3 : int(...COWS_PER_FARMER) }, (_, c) => ({
      tagId: String(int(100000000000, 999999999999)),
      name: COWS[(start + c) % COWS.length],
    }))
    const doc = { _id: id(), name: demo ? 'Ramesh Gowda' : person(), phone: demo ? '9000000003' : mobile(), village, societyCode: soc.code, cows }
    farmers.push({
      doc, demo, soc,
      baseEc: between(4.4, 5.2),
      risk: (HOTSPOTS.includes(village) ? 0.08 : 0.025) * between(0.5, 1.5),
      litres: cows.length * between(2.5, 4.5),
    })
    users.push({ name: doc.name, phone: doc.phone, role: 'farmer', societyCode: soc.code })
  }
  const sample = farmers.filter((f) => f.soc === soc).slice(0, 3).map((f) => f.doc.phone).join(', ')
  logins.find((l) => l.who.startsWith(soc.code)).farmers = `${count} farmers, e.g. ${sample}`
}

console.log('Creating milk history...')
const now = Date.now()
const today = new Date().setHours(0, 0, 0, 0)
const entries = [], vets = []

for (const f of farmers) {
  const past = []
  let sickDays = 0, peak = 0, open = 0
  f.vets = []

  for (let d = DAYS - 1; d >= 0; d--) {
    if (sickDays === 0 && rand() < f.risk) { sickDays = int(3, 7); peak = between(0.12, 0.4) }
    if (f.demo && d === 1) { sickDays = 2; peak = 0.16 }

    for (const [session, hour] of [['morning', 7], ['evening', 18]]) {
      const createdAt = new Date(today - d * DAY + (hour + between(-0.5, 1.5)) * 60 * 60 * 1000)
      if (createdAt > now) continue

      const rise = sickDays ? peak * between(0.7, 1.1) : 0
      const ec = round(f.baseEc * (1 + rise) * between(0.97, 1.03), 2)
      const recent = past.filter((e) => e.createdAt >= createdAt - 14 * DAY)
      const baselineEc = recent.length ? +(recent.reduce((sum, e) => sum + e.ec, 0) / recent.length).toFixed(2) : ec
      const changePct = Math.round(((ec - baselineEc) / baselineEc) * 1000) / 10
      const clots = rise > 0.25 && rand() < 0.4
      const status = clots || changePct > 20 ? 'RED' : changePct >= 10 ? 'YELLOW' : 'GREEN'

      const entry = {
        _id: id(), farmer: f.doc._id, societyCode: f.soc.code, session,
        litres: round(f.litres * (session === 'morning' ? 0.55 : 0.45) * (sickDays ? 0.85 : 1) * between(0.9, 1.1)),
        ec, tempC: round(between(34, 37)), baselineEc, changePct, clots, status,
        message: MSG[status], operator: f.soc.operators[session], createdAt,
      }
      entries.push(entry)
      past.push(entry)

      if (createdAt > open) open = 0
      if (status === 'GREEN' || open) continue

      const vet = { _id: id(), farmer: f.doc._id, milkEntry: entry._id, level: status, createdAt }
      if (now - createdAt > 3 * DAY) {
        if (rand() < 0.75) {
          const cow = pick(f.doc.cows)
          Object.assign(vet, {
            status: 'treated', cowTag: cow.tagId, cmt: pick(['T', '1', '2', '3']), notes: pick(NOTES),
            withdrawalUntil: new Date(createdAt.getTime() + (1 + int(3, 5)) * DAY),
          })
          if (!cow.withdrawalUntil || vet.withdrawalUntil > cow.withdrawalUntil) cow.withdrawalUntil = vet.withdrawalUntil
        } else {
          vet.status = 'self'
        }
        open = createdAt.getTime() + 2 * DAY
      } else {
        vet.status = f.demo || rand() < 0.6 ? 'booked' : 'visited'
        open = Infinity
      }
      vets.push(vet)
      f.vets.push(vet)
    }
    if (sickDays) sickDays--
  }

  const openCase = f.vets.find((v) => ['booked', 'visited'].includes(v.status))
  const sickCow = openCase && pick(f.doc.cows)
  for (const cow of f.doc.cows) {
    const previous = f.vets.filter((v) => v.cowTag === cow.tagId).length
    const condition = cow === sickCow ? (openCase.level === 'RED' ? 'clinical' : 'subclinical') : weighted(OTHER_CONDITIONS)
    cow.check = healthCheck(condition, previous)
  }
}

const save = async (Model, docs, label) => {
  for (let i = 0; i < docs.length; i += 5000) await Model.insertMany(docs.slice(i, i + 5000))
  console.log(`  ${label.padEnd(14)} ${docs.length}`)
}
console.log('Saving...')
await save(User, users.map((u) => ({ ...u, password })), 'users')
await save(Farmer, farmers.map((f) => f.doc), 'farmers')
await save(MilkEntry, entries, 'milk entries')
await save(VetRequest, vets, 'vet requests')

const count = (st) => entries.filter((e) => e.status === st).length
const cows = farmers.reduce((n, f) => n + f.doc.cows.length, 0)
console.log(`\n${societies.length} societies, ${farmers.length} farmers, ${cows} cows, ${users.length - farmers.length} staff`)
console.log(`Milk tests: GREEN ${count('GREEN')}, YELLOW ${count('YELLOW')}, RED ${count('RED')}`)
console.log(`Vet visits: ${vets.length} (open ${vets.filter((v) => ['booked', 'visited'].includes(v.status)).length})`)
console.log(`\nLogins, password ${PASSWORD}  (demo: 9000000001 society, 9000000002 union, 9000000003 farmer, 9000000006 vet)`)
console.table(logins)
await mongoose.disconnect()
