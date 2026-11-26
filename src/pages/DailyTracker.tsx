import { useEffect, useState } from 'react'
import { supabase, today, CATEGORIES } from '../lib/supabase'

type Item = { minutes: number; details: string; learned: string; evidence_url: string }
const empty: Item = { minutes: 0, details: '', learned: '', evidence_url: '' }

export default function DailyTracker() {
  const [day, setDay] = useState(today())
  const [items, setItems] = useState<Record<string, Item>>({})
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    (async () => {
      setStatus(null)
      const { data } = await supabase.from('daily_activity').select('id,notes,daily_activity_items(*)').eq('day', day).maybeSingle()
      setNotes(data?.notes ?? '')
      const m: Record<string, Item> = {}
      data?.daily_activity_items?.forEach((i: any) => (m[i.category] = { minutes: i.minutes, details: i.details ?? '', learned: i.learned ?? '', evidence_url: i.evidence_url ?? '' }))
      setItems(m)
    })()
  }, [day])

  const toggle = (c: string) => setItems(p => { const n = { ...p }; if (n[c]) delete n[c]; else n[c] = { ...empty }; return n })
  const set = (c: string, k: keyof Item, v: string) => setItems(p => ({ ...p, [c]: { ...p[c], [k]: k === 'minutes' ? Math.max(0, +v || 0) : v } }))

  async function save() {
    const cats = Object.keys(items)
    if (!cats.length) return setStatus({ ok: false, text: 'Tick at least one activity you actually did. An empty check-in does not count.' })
    setBusy(true)
    const { data: a, error } = await supabase.from('daily_activity').upsert({ day, notes }, { onConflict: 'user_id,day' }).select('id').single()
    if (error || !a) { setBusy(false); return setStatus({ ok: false, text: error?.message ?? 'Save failed' }) }
    await supabase.from('daily_activity_items').delete().eq('activity_id', a.id)
    const { error: e2 } = await supabase.from('daily_activity_items').insert(cats.map(category => ({ activity_id: a.id, category, ...items[category], evidence_url: items[category].evidence_url || null })))
    if (!e2) await supabase.from('xp_transactions').upsert({ event_key: `daily:${day}`, points: 10 }, { onConflict: 'user_id,event_key', ignoreDuplicates: true })
    setBusy(false)
    setStatus(e2 ? { ok: false, text: e2.message } : { ok: true, text: 'Day saved. Streak, graph and XP updated.' })
  }

  const field = 'rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600'
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Today's Check-in</h1>
        <input type="date" max={today()} value={day} onChange={e => setDay(e.target.value)} className={field} />
      </div>
      {CATEGORIES.map(c => (
        <div key={c} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <label className="flex items-center gap-3 font-medium"><input type="checkbox" className="h-4 w-4 accent-blue-600" checked={!!items[c]} onChange={() => toggle(c)} />{c}</label>
          {items[c] && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <input className={field} type="number" min={0} placeholder="Minutes worked" value={items[c].minutes || ''} onChange={e => set(c, 'minutes', e.target.value)} />
              <input className={field} placeholder="Evidence link (optional)" value={items[c].evidence_url} onChange={e => set(c, 'evidence_url', e.target.value)} />
              <input className={field} placeholder="What did I do?" value={items[c].details} onChange={e => set(c, 'details', e.target.value)} />
              <input className={field} placeholder="What did I learn?" value={items[c].learned} onChange={e => set(c, 'learned', e.target.value)} />
            </div>
          )}
        </div>
      ))}
      <textarea className={field + ' w-full'} rows={3} placeholder="Daily notes" value={notes} onChange={e => setNotes(e.target.value)} />
      {status && <p className={status.ok ? 'text-blue-600' : 'text-red-600'}>{status.text}</p>}
      <button onClick={save} disabled={busy} className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{busy ? 'Saving…' : '✓ COMPLETE TODAY'}</button>
    </div>
  )
}