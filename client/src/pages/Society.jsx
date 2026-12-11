import { useEffect, useState } from 'react'
import { FlaskConical, Loader2, Milk, Moon, Search, Sun, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Field, Section, SimpleTable, StatusBadge } from '@/components/Shell'
import { api, day, STATUS, time } from '@/lib/api'

export default function Society() {
  const [phone, setPhone] = useState('')
  const [farmer, setFarmer] = useState(null)
  const [form, setForm] = useState({ session: new Date().getHours() < 12 ? 'morning' : 'evening', litres: '', ec: '', clots: false })
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState(null)
  const [today, setToday] = useState([])

  const loadToday = () => api('/society/today').then(setToday)
  useEffect(() => { loadToday() }, [])

  const find = async (e) => {
    e.preventDefault()
    setResult(null)
    try {
      setFarmer((await api(`/farmers/${phone}`)).farmer)
    } catch (err) {
      setFarmer(null)
      toast.error(err.message)
    }
  }

  const test = async () => {
    setTesting(true)
    setResult(null)
    try {
      setResult(await api('/milk/start', { phone: farmer.phone, ...form }))
      loadToday()
    } catch (err) {
      toast.error(err.message)
    }
    setTesting(false)
  }

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="New delivery" desc="Find the farmer, enter litres and the milk EC (or leave EC empty and pour 20 ml into the cup)">
          <div className="space-y-4">
            <div className="flex gap-2">
              <form onSubmit={find} className="flex flex-1 gap-2">
                <Input placeholder="Farmer phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                <Button variant="outline"><Search /> Find</Button>
              </form>
              <AddFarmer onAdded={(f) => { setFarmer(f); setPhone(f.phone) }} />
            </div>

            {farmer && (
              <>
                <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                  <p className="text-lg font-semibold">{farmer.name}</p>
                  <p className="text-sm text-muted-foreground">{farmer.village} · {farmer.cows.length} cows · {farmer.phone}</p>
                  {farmer.cows.filter((c) => new Date(c.withdrawalUntil) > new Date()).map((c) => (
                    <p key={c._id} className="mt-1 text-sm font-medium text-amber-700">⚠ {c.name} ({c.tagId}) on medicine: keep her milk aside till {day(c.withdrawalUntil)}</p>
                  ))}
                </div>
                <Tabs value={form.session} onValueChange={(session) => setForm({ ...form, session })}>
                  <TabsList className="w-full">
                    <TabsTrigger value="morning"><Sun /> Morning</TabsTrigger>
                    <TabsTrigger value="evening"><Moon /> Evening</TabsTrigger>
                  </TabsList>
                </Tabs>
                <div className="grid grid-cols-2 gap-4">
                  <Field name="litres" label="Litres" type="number" step="0.1" value={form.litres} onChange={set} />
                  <Field name="ec" label="Milk EC (mS/cm)" type="number" step="0.01" placeholder="from cup" value={form.ec} onChange={set} />
                </div>
                <Label className="flex items-center gap-2">
                  <Checkbox checked={form.clots} onCheckedChange={(clots) => setForm({ ...form, clots })} />
                  Clots or flakes seen in the milk
                </Label>
                <Button className="w-full" size="lg" disabled={testing || !form.litres} onClick={test}>
                  {testing ? <><Loader2 className="animate-spin" /> Testing...</> : <><FlaskConical /> Test milk</>}
                </Button>
              </>
            )}
          </div>
        </Section>
        <Result entry={result} testing={testing} />
      </div>

      <Section title="Today's deliveries" desc={`${today.length} deliveries so far`}>
        <SimpleTable
          head={['Time', 'Farmer', 'Session', 'Litres', 'EC', 'Result']}
          rows={today.map((e) => [time(e.createdAt), e.farmer?.name, e.session, e.litres, e.ec, <StatusBadge status={e.status} />])}
        />
      </Section>
    </>
  )
}

function Result({ entry, testing }) {
  if (!entry) {
    return (
      <div className="flex min-h-72 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-white text-muted-foreground">
        <Milk className={`size-12 ${testing ? 'animate-bounce text-green-600' : ''}`} />
        {testing ? 'Waiting for the cup...' : 'The result will show here'}
      </div>
    )
  }
  const s = STATUS[entry.status]
  return (
    <div className={`flex min-h-72 flex-col items-center justify-center rounded-xl p-8 text-center text-white ${s.color}`}>
      <p className="text-4xl font-bold">{s.label}</p>
      <p className="mt-2 text-xl">{s.hint}</p>
      <p className="mt-6 text-sm opacity-90">
        {entry.farmer.name} · {entry.litres} L · EC {entry.ec} mS/cm ({entry.changePct}% vs 14-day average)
      </p>
    </div>
  )
}

function AddFarmer({ onAdded }) {
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({})
  const set = (e) => setF({ ...f, [e.target.name]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    const cows = f.tags.split(',').map((tagId, i) => ({ tagId: tagId.trim(), name: `Cow ${i + 1}` }))
    try {
      onAdded(await api('/farmers', { ...f, cows }))
      setOpen(false)
      toast.success('Farmer added')
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><UserPlus /> New</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New farmer</DialogTitle>
          <DialogDescription>Results are shared with the vet and union only with the farmer's consent.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <Field name="name" label="Name" onChange={set} required />
          <Field name="phone" label="Phone" onChange={set} required />
          <Field name="village" label="Village" onChange={set} required />
          <Field name="tags" label="Cow ear-tag IDs (Pashu Aadhaar), comma separated" onChange={set} required />
          <Button className="w-full">Save farmer</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
