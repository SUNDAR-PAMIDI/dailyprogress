import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, today } from '../lib/supabase'

type Row = { day: string; daily_activity_items: { minutes: number }[] }
const shade = ['#EEF2F7', '#DBEAFE', '#93C5FD', '#2563EB', '#1E3A8A']
const level = (r?: Row) => { if (!r || !r.daily_activity_items.length) return 0; const s = r.daily_activity_items.length + r.daily_activity_items.reduce((a, i) => a + i.minutes, 0) / 60; return s < 2 ? 1 : s < 4 ? 2 : s < 6 ? 3 : 4 }
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function Dashboard({ name }: { name: string }) {
  const [year, setYear] = useState(new Date().getFullYear())
  const [rows, setRows] = useState<Row[]>([])
  const [xp, setXp] = useState(0)
  const [all, setAll] = useState<string[]>([])
  const [sel, setSel] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    supabase.from('daily_activity').select('day,daily_activity_items(minutes)').gte('day', `${year}-01-01`).lte('day', `${year}-12-31`).then(({ data }) => { setRows((data as Row[]) ?? []); setLoading(false) })
  }, [year])
  useEffect(() => {
    supabase.from('daily_activity').select('day').then(({ data }) => setAll((data ?? []).map(d => d.day).sort()))
    supabase.from('xp_transactions').select('points').then(({ data }) => setXp((data ?? []).reduce((a, x) => a + x.points, 0)))
  }, [])

  const stats = useMemo(() => {
    const set = new Set(all); let longest = 0, run = 0, prev: Date | null = null
    for (const d of all) { const cur = new Date(d + 'T00:00:00'); run = prev && (cur.getTime() - prev.getTime()) / 864e5 === 1 ? run + 1 : 1; longest = Math.max(longest, run); prev = cur }
    const c = new Date(); if (!set.has(iso(c))) c.setDate(c.getDate() - 1)
    let current = 0; while (set.has(iso(c))) { current++; c.setDate(c.getDate() - 1) }
    return { current, longest, total: all.length }
  }, [all])

  const map = useMemo(() => new Map(rows.map(r => [r.day, r])), [rows])
  const days = useMemo(() => { const out: (string | null)[] = []; const s = new Date(year, 0, 1); for (let i = 0; i < s.getDay(); i++) out.push(null); for (let d = new Date(s); d.getFullYear() === year; d.setDate(d.getDate() + 1)) out.push(iso(d)); return out }, [year])
  const h = new Date().getHours(), greet = h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening'
  const doneToday = all.includes(today()), lvl = Math.floor(xp / 100) + 1
  const card = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm'

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">{greet}, {name.split(' ')[0]}</h1><p className="text-sm text-slate-500">{new Date().toLocaleDateString(undefined, { dateStyle: 'full' })}</p></div>
        <Link to="/daily" className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">{doneToday ? '✓ Edit Today' : '✓ COMPLETE TODAY'}</Link>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[['Current streak', stats.current], ['Longest streak', stats.longest], ['Active days', stats.total], ['Level', lvl], ['Total XP', xp]].map(([l, v]) => <div key={l} className={card}><div className="text-xs text-slate-500">{l}</div><div className="text-2xl font-bold text-blue-600">{v}</div></div>)}
      </div>
      <div className={card}>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">{year} ACTIVITY</h2>
          <select value={year} onChange={e => setYear(+e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1 text-sm">{[0, 1, 2, 3].map(i => <option key={i}>{new Date().getFullYear() - i}</option>)}</select></div>
        {loading ? <p className="text-sm text-slate-500">Loading…</p> : (
          <div className="overflow-x-auto"><div className="grid grid-flow-col grid-rows-7 gap-[3px]" style={{ width: 'max-content' }}>
            {days.map((d, i) => d ? <button key={d} title={d} onClick={() => setSel(d)} className="h-3 w-3 rounded-sm" style={{ background: shade[level(map.get(d))], outline: sel === d ? '2px solid #1D4ED8' : 'none' }} /> : <span key={i} className="h-3 w-3" />)}
          </div></div>)}
        <div className="mt-2 flex items-center justify-end gap-1 text-xs text-slate-500">Less {shade.map(s => <span key={s} className="h-3 w-3 rounded-sm" style={{ background: s }} />)} More</div>
        {sel && <p className="mt-3 text-sm">{sel}: {map.get(sel)?.daily_activity_items.length ?? 0} activities, {Math.round((map.get(sel)?.daily_activity_items.reduce((a, i) => a + i.minutes, 0) ?? 0) / 6) / 10} h logged. <Link className="text-blue-600" to="/daily">Edit</Link></p>}
      </div>
      {!all.length && !loading && <p className="text-sm text-slate-500">No activity yet. Tick what you actually did in the Daily Tracker to start your streak.</p>}
    </div>
  )
}