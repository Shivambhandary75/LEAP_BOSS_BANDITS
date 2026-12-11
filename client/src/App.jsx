import { useState } from 'react'
import {Toaster} from '@/components/ui/sonner'
import {Shell} from "@/components/Shell"
import Login from '@/pages/Login'
import Society from '@/pages/Society'
import Farmer from '@/pages/Farmer'
import Union from '@/pages/Union'
import Vet from '@/pages/Vet'


const PAGES = {
  society:Society, farmer: Farmer , union:Union, vet: Vet}



export function App() {
  const [user,setUser]=useState(()=>JSON.parse(sessionStorage.getItem('user')||'null'))
  const Page = PAGES[user?.role]
  return(
    <>
    <Toaster richColors
     position = "top-center"/>
     {Page? <Shell user={user}><Page/></Shell> : <Login onLogin={setUser}/>}
    </>
  )
}

export default App
