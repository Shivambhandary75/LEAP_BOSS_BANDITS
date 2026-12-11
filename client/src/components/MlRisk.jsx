import { useState } from 'react'
import { Brain } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

// AI check: mastitis risk + look-alikes that also raise EC (heat stress, estrus, fever...)
export default function MlRisk({ input }) {
  const [risk, setRisk] = useState(null)
  const check = () => api('/predict', input).then(setRisk).catch((err) => toast.error(err.message))
  return (
    <div className="space-y-2">
      <Button size="sm" variant="outline" onClick={check}><Brain /> AI health check</Button>
      {risk && (
        <div className="space-y-1 rounded-lg bg-green-50 p-3 text-sm">
          <p className="text-lg font-bold">{Math.round(risk.probability * 100)}% mastitis risk ({risk.label})</p>
          {risk.topReasons.map((r) => <p key={r}>• {r}</p>)}
          {risk.others.map((o) => <p key={o.name}>Could also be {o.name}: {Math.round(o.probability * 100)}%</p>)}
        </div>
      )}
    </div>
  )
}
