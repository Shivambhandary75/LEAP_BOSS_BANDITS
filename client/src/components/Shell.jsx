import { Milk, LogOut } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { STATUS } from '@/lib/api'

export function Shell({ user, children }) {
  const logout = () => { sessionStorage.removeItem('user'); location.reload() }
  return (
    <div className="min-h-screen bg-green-50/50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between p-4">
          <Logo />
          <div className="flex items-center gap-3 text-sm">
            {user.name} <Badge variant="secondary" className="capitalize">{user.role}</Badge>
            <Button variant="ghost" size="icon" onClick={logout}><LogOut /></Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 p-4">{children}</main>
    </div>
  )
}

export const Logo = ({ className = 'text-green-700' }) => (
  <div className={`flex items-center gap-2 text-xl font-bold ${className}`}><Milk /> GoPal</div>
)

export const StatusBadge = ({ status }) => (
  <Badge className={`${STATUS[status].color} text-white`}>{STATUS[status].label}</Badge>
)

export const Dot = ({ status }) => <span className={`inline-block size-4 shrink-0 rounded-full ${STATUS[status].color}`} />

export const Field = ({ label, ...props }) => (
  <div className="space-y-2"><Label htmlFor={props.name}>{label}</Label><Input id={props.name} {...props} /></div>
)

// Small form from a list of [name, label]; sends { name: value } to onSubmit
export function QuickForm({ fields, values, button, onSubmit }) {
  const submit = (e) => { e.preventDefault(); onSubmit(Object.fromEntries(new FormData(e.target))) }
  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-3">
      {fields.map(([name, label]) => <Field key={name} name={name} label={label} defaultValue={values?.[name]} />)}
      <Button className="col-span-2">{button}</Button>
    </form>
  )
}

export const Section = ({ title, desc, children, className }) => (
  <Card className={className}>
    <CardHeader><CardTitle>{title}</CardTitle>{desc && <CardDescription>{desc}</CardDescription>}</CardHeader>
    <CardContent>{children}</CardContent>
  </Card>
)

export const Stat = ({ label, value, icon: Icon }) => (
  <Card>
    <CardContent className="flex items-center justify-between">
      <div><p className="text-sm text-muted-foreground">{label}</p><p className="text-3xl font-bold">{value}</p></div>
      <Icon className="size-8 text-green-600" />
    </CardContent>
  </Card>
)

export const SimpleTable = ({ head, rows }) => (
  <Table>
    <TableHeader><TableRow>{head.map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
    <TableBody>
      {rows.map((row, i) => <TableRow key={i}>{row.map((cell, j) => <TableCell key={j}>{cell}</TableCell>)}</TableRow>)}
    </TableBody>
  </Table>
)
