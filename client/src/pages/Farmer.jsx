import { useEffect, useState } from 'react'
import { Flame, Gift, Stethoscope } from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dot, QuickForm, Section, SimpleTable, Stat, StatusBadge } from '@/components/Shell'
import CareGuide from '@/components/CareGuide'
import MlRisk from '@/components/MlRisk'
import { api, BONUS_PER_LITRE, COW_CHECK, day, mlInput, STATUS } from '@/lib/api'

export default function Farmer() {
  const [data, setData] = useState(null)
  const load = () => api('/milk/me').then(setData)
  useEffect(() => {
    load()
    const timer = setInterval(load, 5000)
    return () => clearInterval(timer)
  }, [])
  if (!data) return null

  const { farmer, entries, vet } = data
  const cows = farmer?.cows || []
  const save = (path, body, method) => api(path, body, method)
    .then(() => { toast.success('Saved'); load() }).catch((err) => toast.error(err.message))

  const firstNotGreen = entries.findIndex((e) => e.status !== 'GREEN')
  const streak = firstNotGreen === -1 ? entries.length : firstNotGreen
  const bonus = entries.filter((e) => e.status === 'GREEN').reduce((sum, e) => sum + e.litres * BONUS_PER_LITRE, 0)
  const today = entries.filter((e) => new Date(e.createdAt).toDateString() === new Date().toDateString())

  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold">Namaskara, {farmer?.name} 🙏</h1>

      <div className="grid grid-cols-2 gap-3">
        {['morning', 'evening'].map((session) => {
          const e = today.find((x) => x.session === session)
          return (
            <Card key={session}>
              <CardContent className="space-y-2">
                <p className="text-sm capitalize text-muted-foreground">{session}</p>
                {e ? <><StatusBadge status={e.status} /><p>{STATUS[e.status].kn}</p><p className="text-sm">{e.litres} L</p></> : 'Not delivered yet'}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {vet && ['booked', 'visited'].includes(vet.status) && (
        <Alert className="border-green-600 bg-green-50">
          <Stethoscope />
          <AlertTitle>Free vet visit booked</AlertTitle>
          <AlertDescription>
            The 1962 vet will check which cow needs care. Status: {vet.status}
            {vet.status === 'booked' && (
              <Button size="sm" variant="outline" className="mt-2" onClick={() => save(`/vet/${vet._id}`, { status: 'self' }, 'PATCH')}>
                No thanks, I will care for my cow myself
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Healthy streak" value={streak} icon={Flame} />
        <Stat label={`Bonus earned (₹${BONUS_PER_LITRE}/L healthy milk)`} value={`₹${bonus}`} icon={Gift} />
      </div>

      <CareGuide />

      <Section title={`My cows (${cows.length})`} desc="Add a health check, then ask the AI. It also spots look-alikes like heat stress or estrus.">
        <div className="space-y-4">
          {cows.map((c) => (
            <div key={c._id} className="space-y-2 rounded-lg border p-3">
              <p className="font-semibold">{c.name} <span className="text-sm font-normal text-muted-foreground">· {c.tagId}</span></p>
              {new Date(c.withdrawalUntil) > new Date() && (
                <Badge className="bg-amber-500 text-white">On medicine: keep her milk aside till {day(c.withdrawalUntil)}</Badge>
              )}
              <details>
                <summary className="cursor-pointer text-sm text-green-700">Health check</summary>
                <QuickForm fields={COW_CHECK} values={c.check} button="Save health check"
                  onSubmit={(check) => save(`/cows/${c.tagId}`, check, 'PATCH')} />
              </details>
              <MlRisk input={{ ...mlInput(entries[0]), ...c.check }} />
            </div>
          ))}
          <QuickForm fields={[['name', 'Cow name'], ['tagId', 'Ear tag (Pashu Aadhaar)']]} button="Add cow"
            onSubmit={(cow) => save('/cows', cow)} />
        </div>
      </Section>

      <Section title="Last 14 deliveries">
        <div className="flex flex-wrap gap-2">
          {entries.slice(0, 14).reverse().map((e) => <Dot key={e._id} status={e.status} />)}
        </div>
      </Section>

      <Section title="History">
        <SimpleTable
          head={['Date', 'Litres', 'Result']}
          rows={entries.map((e) => [day(e.createdAt), e.litres, <span className="flex items-center gap-2 whitespace-normal"><Dot status={e.status} /> {e.message}</span>])}
        />
      </Section>
    </div>
  )
}
