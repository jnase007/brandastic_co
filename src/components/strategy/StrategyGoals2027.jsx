import { useEffect, useState } from 'react'
import { ExternalLink, Target } from 'lucide-react'
import { Input } from '../ui/input'
import { loadStrategyGoals, saveStrategyGoals, OWNERS } from '../../lib/strategyGoals'

export default function StrategyGoals2027() {
  const [goals, setGoals] = useState(loadStrategyGoals)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    saveStrategyGoals(goals)
  }, [goals])

  const updateGoal = (id, patch) => {
    setGoals((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)))
  }

  const addGoal = () => {
    setGoals((rows) => [
      ...rows,
      { id: `goal-${Date.now()}`, title: '', body: '', owner: 'Unassigned', href: '', done: false, doneAt: '' },
    ])
    setEditing(true)
  }

  const markGoal = (id, done) => {
    setGoals((rows) =>
      rows.map((row) => (row.id === id ? { ...row, done, doneAt: done ? new Date().toISOString() : '' } : row))
    )
  }

  const openGoals = goals.filter((goal) => !goal.done)
  const doneGoals = goals.filter((goal) => goal.done)

  const removeGoal = (id) => {
    setGoals((rows) => rows.filter((row) => row.id !== id))
  }

  return (
    <div className="mt-8 rounded-2xl border-2 border-brand-orange bg-gradient-to-br from-orange-50 to-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-orange text-white">
            <Target className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-orange">Strategy 2027</p>
            <h2 className="mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">Brandastic top goals 2027</h2>
            <p className="mt-1 text-sm text-muted-foreground">The important list. Mark done when it’s finished. Completed stays on this page for the year.</p>
            <p className="mt-2 text-sm font-semibold text-slate-800">{doneGoals.length} completed in 2027 · {openGoals.length} still open</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setEditing((value) => !value)} className="rounded-lg border px-3 py-1.5 text-sm font-medium">
            {editing ? 'Done' : 'Update'}
          </button>
          <button type="button" onClick={addGoal} className="rounded-lg bg-brand-orange px-3 py-1.5 text-sm font-medium text-white">
            Add goal
          </button>
        </div>
      </div>
      <ol className="mt-4 space-y-3">
        {openGoals.map((goal, index) => (
          <li key={goal.id} className="rounded-lg border bg-background p-4">
            {editing ? (
              <div className="space-y-2">
                <Input value={goal.title} onChange={(event) => updateGoal(goal.id, { title: event.target.value })} placeholder="Goal" />
                <textarea
                  className="min-h-[80px] w-full rounded-md border px-3 py-2 text-sm"
                  value={goal.body}
                  onChange={(event) => updateGoal(goal.id, { body: event.target.value })}
                  placeholder="What this means"
                />
                <Input value={goal.href || ''} onChange={(event) => updateGoal(goal.id, { href: event.target.value })} placeholder="Link (optional)" />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-sm text-muted-foreground">Owner</label>
                  <select
                    className="h-10 rounded-md border px-2 text-sm"
                    value={goal.owner || 'Unassigned'}
                    onChange={(event) => updateGoal(goal.id, { owner: event.target.value })}
                  >
                    {OWNERS.map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                  <button type="button" onClick={() => markGoal(goal.id, true)} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white">Mark done</button>
                  <button type="button" onClick={() => removeGoal(goal.id)} className="ml-auto text-sm text-red-600">Remove</button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-sm font-semibold">
                    <span className="mr-2 text-brand-orange">{index + 1}.</span>
                    {goal.title || 'Untitled'}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                      {goal.owner || 'Unassigned'}
                    </span>
                    <button type="button" onClick={() => markGoal(goal.id, true)} className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                      Mark done
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{goal.body}</p>
                {goal.href ? (
                  <a href={goal.href} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand-orange hover:underline">
                    Open link <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : null}
              </>
            )}
          </li>
        ))}
      </ol>
      {!openGoals.length ? <p className="mt-4 text-sm text-muted-foreground">No open goals. Add one or reopen from Completed.</p> : null}
      <div className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <h3 className="text-lg font-bold text-emerald-900">Completed · 2027</h3>
        <p className="mt-1 text-sm text-emerald-800">{doneGoals.length} {doneGoals.length === 1 ? 'goal' : 'goals'} accomplished this year.</p>
        {doneGoals.length ? (
          <ol className="mt-3 space-y-2">
            {doneGoals.map((goal) => (
              <li key={goal.id} className="rounded-lg border border-emerald-100 bg-white p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-sm font-semibold line-through decoration-emerald-600/50">{goal.title || 'Untitled'}</p>
                  <button type="button" onClick={() => markGoal(goal.id, false)} className="text-xs font-medium text-slate-600 hover:underline">Reopen</button>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{goal.body}</p>
                {goal.doneAt ? <p className="mt-1 text-xs text-emerald-800">Done {new Date(goal.doneAt).toLocaleDateString()}</p> : null}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-emerald-800">Nothing archived yet. Mark a goal done and it lands here.</p>
        )}
      </div>
    </div>
  )
}
