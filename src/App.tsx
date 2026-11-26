import { useEffect, useState } from 'react'
import { Routes, Route, Navigate, NavLink } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { LayoutDashboard, CalendarCheck, LogOut } from 'lucide-react'
import { supabase } from './lib/supabase'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import DailyTracker from './pages/DailyTracker'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])
  if (!ready) return <div className="p-10 text-slate-500">Loading…</div>
  if (!session) return <Routes><Route path="*" element={<Auth />} /></Routes>
  const link = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`
  const name = session.user.user_metadata?.full_name || session.user.email
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex gap-1 border-b border-slate-200 bg-white p-3 md:w-60 md:flex-col md:border-b-0 md:border-r">
        <div className="hidden px-3 py-2 text-lg font-bold text-blue-600 md:block">ProgressOS</div>
        <NavLink to="/" end className={link}><LayoutDashboard size={16} />Dashboard</NavLink>
        <NavLink to="/daily" className={link}><CalendarCheck size={16} />Daily Tracker</NavLink>
        <div className="ml-auto md:ml-0 md:mt-auto">
          <div className="hidden truncate px-3 text-xs text-slate-500 md:block">{name}</div>
          <button onClick={() => supabase.auth.signOut()} className={link({ isActive: false }) + ' w-full'}><LogOut size={16} />Sign out</button>
        </div>
      </aside>
      <main className="flex-1 p-4 md:p-8">
        <Routes>
          <Route path="/" element={<Dashboard name={name} />} />
          <Route path="/daily" element={<DailyTracker />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  )
}