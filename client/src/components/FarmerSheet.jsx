import { useEffect, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Section, SimpleTable, StatusBadge } from '@/components/Shell'
import MlRisk from '@/components/MlRisk'
import { api, day, mlInput } from '@/lib/api'

export default function FarmerSheet({ phone, onClose }) {
  const [data, setData] = useState(null)
  useEffect(() => { api(`/farmers/${phone}`).then(setData) }, [phone])
  if (!data) return null

  const { farmer, entries } = data
  const last = entries[0]
  const chart = [...entries].reverse().map((e) => ({ day: day(e.createdAt), ec: e.ec }))

  return (
    <Sheet open onOpenChange={onClose}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle className="text-2xl">{farmer.name}</SheetTitle>
          <SheetDescription>{farmer.village} · {farmer.phone} · Society {farmer.societyCode}</SheetDescription>
        </SheetHeader>

        <div className="space-y-6 px-4 pb-6">
          <div>
            <h3 className="mb-2 font-semibold">Milk EC trend (mS/cm) vs 14-day average</h3>
            <ChartContainer config={{ ec: { label: 'EC', color: '#16a34a' } }} className="h-56 w-full">
              <LineChart data={chart}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="day" tickLine={false} />
                <YAxis domain={['auto', 'auto']} width={32} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ReferenceLine y={last?.baselineEc} stroke="#94a3b8" strokeDasharray="4 4" />
                <Line dataKey="ec" stroke="var(--color-ec)" strokeWidth={2} dot={false} />
              </LineChart>
            </ChartContainer>
          </div>

          <Section title="AI health check per cow" desc="A second opinion. The farmer's own EC baseline stays the main decision.">
            {farmer.cows.map((c) => (
              <div key={c._id} className="space-y-2 border-b py-3 last:border-0">
                <p className="font-semibold">{c.name} · {c.tagId}</p>
                <MlRisk input={{ ...mlInput(last), ...c.check }} />
              </div>
            ))}
          </Section>

          <SimpleTable
            head={['Date', 'Session', 'EC', 'Change', 'Result']}
            rows={entries.slice(0, 10).map((e) => [day(e.createdAt), e.session, e.ec, `${e.changePct}%`, <StatusBadge status={e.status} />])}
          />
        </div>
      </SheetContent>
    </Sheet>
  )
}
