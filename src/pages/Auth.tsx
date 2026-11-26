import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export default function Auth() {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login')
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' })
  const [show, setShow] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault(); setMsg(null)
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setMsg({ ok: false, text: 'Enter a valid email.' })
    if (mode !== 'reset' && f.password.length < 8) return setMsg({ ok: false, text: 'Password must be at least 8 characters.' })
    if (mode === 'signup' && f.password !== f.confirm) return setMsg({ ok: false, text: 'Passwords do not match.' })
    setBusy(true)
    const r = mode === 'login' ? await supabase.auth.signInWithPassword({ email: f.email, password: f.password })
      : mode === 'signup' ? await supabase.auth.signUp({ email: f.email, password: f.password, options: { data: { full_name: f.name } } })
      : await supabase.auth.resetPasswordForEmail(f.email, { redirectTo: window.location.origin })
    setBusy(false)
    if (r.error) setMsg({ ok: false, text: r.error.message })
    else if (mode === 'signup' && !('session' in r.data && r.data.session)) setMsg({ ok: true, text: 'Check your email to confirm your account.' })
    else if (mode === 'reset') setMsg({ ok: true, text: 'Password reset link sent.' })
  }
  const input = 'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600'
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-blue-50 to-white p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-xl font-bold text-blue-600">ProgressOS</div>
        <p className="text-sm text-slate-500">Track Your Growth. Build Your Future.</p>
        <h1 className="text-lg font-semibold">{mode === 'login' ? 'Welcome back' : mode === 'signup' ? 'Create your account' : 'Reset password'}</h1>
        {mode === 'signup' && <input className={input} placeholder="Full name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} required />}
        <input className={input} type="email" placeholder="Email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} required />
        {mode !== 'reset' && <input className={input} type={show ? 'text' : 'password'} placeholder="Password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} required />}
        {mode === 'signup' && <input className={input} type={show ? 'text' : 'password'} placeholder="Confirm password" value={f.confirm} onChange={e => setF({ ...f, confirm: e.target.value })} required />}
        {mode !== 'reset' && <label className="flex items-center gap-2 text-xs text-slate-500"><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} />Show password</label>}
        {msg && <p className={`text-sm ${msg.ok ? 'text-blue-600' : 'text-red-600'}`}>{msg.text}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send reset link'}</button>
        <div className="flex justify-between text-xs text-blue-600">
          <button type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? 'Create account' : 'Back to login'}</button>
          {mode === 'login' && <button type="button" onClick={() => setMode('reset')}>Forgot password?</button>}
        </div>
      </form>
    </div>
  )
}