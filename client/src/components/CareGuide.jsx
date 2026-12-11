import { BookOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

const GUIDE = [
  ['What causes mastitis', 'Germs enter the udder through the teat: dirty hands or udder at milking, a wet or muddy floor, flies, teat injuries, or milk left in the udder.'],
  ['Prevent it every day', 'Wash hands and udder before milking. Milk with the full hand, not the knuckle. Dip teats after milking. Give feed right after milking so the cow stands while the teats close. Keep the shed clean and dry.'],
  ['Care at home', 'Milk the affected cow last and fully, 3-4 times a day. Keep her clean, give fresh water, and keep her milk separate. Do not give antibiotics without a vet.'],
  ['Call the free vet (1962) if', 'The udder is hot, hard or painful, the milk has clots or blood, the cow has fever or stops eating, or the result is not green after 2 days.'],
  ['After antibiotics', "Keep that cow's milk aside for all the withdrawal days the vet gives. After that her milk is safe to pour again."],
]

export default function CareGuide() {
  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="outline" className="w-full"><BookOpen /> Mastitis care guide</Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Healthy udder guide</DialogTitle></DialogHeader>
        {GUIDE.map(([title, text]) => (
          <div key={title}><h3 className="font-semibold text-green-700">{title}</h3><p className="text-sm">{text}</p></div>
        ))}
      </DialogContent>
    </Dialog>
  )
}
