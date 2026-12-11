import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {Field, Logo } from '@/components/Shell'
import {api } from '@/lib/api'

const POINTS = ['₹0 for farmers, always', 'Free 1962 vet visit on early signs', 'Open standard: any milk machine can plug in']

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ role: 'farmer' })
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    try {
      const user = await api(`/auth/${mode}`, form)
      sessionStorage.setItem('user', JSON.stringify(user))
      onLogin(user)
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-green-700 p-12 text-white lg:flex">
        <Logo className="text-white" />
        <div className="space-y-6">
          <h1 className="text-5xl font-bold">Milk is the test.</h1>
          <p className="text-lg text-green-100">
            A free, UPI-style milk health check for small dairy farmers. Every delivery at the society is
            checked for early mastitis signs, and a free vet visit is booked when needed.
          </p>
          {POINTS.map((p) => <p key={p} className="flex items-center gap-2"><CheckCircle2 className="size-5" /> {p}</p>)}
        </div>
        <p className="text-sm text-green-200">Farmer data belongs to the farmer. Shared only with consent.</p>
      </div>

      <div className="flex items-center justify-center bg-green-50/50 p-6">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle className="text-2xl">{mode === 'login' ? 'Welcome back' : 'Create account'}</CardTitle>
            <CardDescription>Use your phone number</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Tabs value={mode} onValueChange={setMode}>
              <TabsList className="w-full">
                <TabsTrigger value="login">Log in</TabsTrigger>
                <TabsTrigger value="register">Sign up</TabsTrigger>
              </TabsList>
            </Tabs>
            <form onSubmit={submit} className="space-y-4">
              {mode === 'register' && <Field name="name" label="Name" onChange={set} required />}
              <Field name="phone" label="Phone" onChange={set} required />
              <Field name="password" label="Password" type="password" onChange={set} required />
              {mode === 'register' && (
                <>
                  <div className="space-y-2">
                    <Label>I am a</Label>
                    <Select value={form.role} onValueChange={(role) => setForm({ ...form, role })}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="farmer">Farmer</SelectItem>
                        <SelectItem value="society">Society operator</SelectItem>
                        <SelectItem value="union">Milk union</SelectItem>
                        <SelectItem value="vet">Vet (1962)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Field name="societyCode" label="Society code" placeholder="MYS01" onChange={set} />
                  {form.role === 'farmer' && <Field name="village" label="Village" onChange={set} />}
                </>
              )}
              <Button className="w-full">{mode === 'login' ? 'Log in' : 'Sign up'}</Button>
            </form>
            <p className="text-center text-xs text-muted-foreground">
              Demo: 9000000001 society · 9000000002 union · 9000000003 farmer · 9000000006 vet · password 1234
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
