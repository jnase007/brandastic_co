import { useEffect, useMemo, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import {
  AUTOMATION_READINESS,
  MEMBER_GROUPS,
  WORKFLOW_STATUSES,
  applyMemberPatch,
  applyWorkflowPatch,
  blankMember,
  blankWorkflow,
  errorMessage,
  insertWorkflow,
  membersInGroup,
  nextSortOrder,
  readinessCounts,
  removeWorkflow,
  teamWorkflowsApiForPage,
} from '../lib/teamWorkflows'
import './team-workflows.css'

const HEAD = 'whitespace-nowrap border border-slate-600 bg-slate-800 px-3 py-3 text-left font-medium text-white'

function Cell({ value, multiline, onSave, placeholder, ariaLabel }) {
  const [on, setOn] = useState(false)
  const [draft, setDraft] = useState(value || '')

  useEffect(() => {
    if (!on) setDraft(value || '')
  }, [value, on])

  const save = () => {
    setOn(false)
    if ((draft || '') !== (value || '')) onSave(draft)
  }

  if (on) {
    const cls = 'w-full rounded-md border border-[#1644ED] bg-white px-2 py-1 text-sm text-slate-900'
    if (multiline) {
      return (
        <textarea
          autoFocus
          aria-label={ariaLabel}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={save}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setDraft(value || '')
              setOn(false)
            }
          }}
          className={`${cls} min-h-[88px]`}
        />
      )
    }
    return (
      <input
        autoFocus
        aria-label={ariaLabel}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            save()
          }
          if (event.key === 'Escape') {
            setDraft(value || '')
            setOn(false)
          }
        }}
        className={cls}
      />
    )
  }

  return (
    <button
      type="button"
      onClick={() => setOn(true)}
      aria-label={ariaLabel}
      className="w-full rounded-lg border border-transparent bg-transparent px-2 py-2 text-left hover:border-dashed hover:border-slate-300"
      title="Click to edit"
    >
      {value ? (
        <span className={multiline ? 'whitespace-pre-wrap text-slate-700' : 'font-medium text-slate-800'}>{value}</span>
      ) : (
        <span className="text-slate-400">{placeholder || 'Click to add'}</span>
      )}
    </button>
  )
}

function ChoiceCell({ value, options, onSave, ariaLabel, placeholder }) {
  return (
    <label className="block px-1 py-1">
      <span className="sr-only">{ariaLabel}</span>
      <select
        aria-label={ariaLabel}
        value={value || ''}
        onChange={(event) => onSave(event.target.value)}
        className="h-10 w-full rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-900"
      >
        <option value="">{placeholder || 'Not set'}</option>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}

function SummaryCard({ label, value, testId }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p data-testid={testId} className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
    </div>
  )
}

export default function TeamWorkflows({ preview = false }) {
  const { user } = useAuth()
  const userIdRef = useRef(user?.id || null)
  userIdRef.current = user?.id || null
  const aliveRef = useRef(true)
  const resolved = teamWorkflowsApiForPage({
    preview,
    client: supabase,
    getUserId: () => userIdRef.current,
  })
  const mode = resolved.mode
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [members, setMembers] = useState([])
  const [workstreams, setWorkstreams] = useState([])
  const [saveState, setSaveState] = useState({ status: 'idle', message: '' })
  const [pendingRemove, setPendingRemove] = useState(null)
  const [loadId, setLoadId] = useState(0)
  const membersRef = useRef(members)
  const modeRef = useRef(mode)
  const apiRef = useRef(resolved.api)
  membersRef.current = members
  modeRef.current = mode
  apiRef.current = resolved.api

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const next = teamWorkflowsApiForPage({
      preview,
      client: supabase,
      getUserId: () => userIdRef.current,
    })
    apiRef.current = next.api
    if (next.mode === 'seed' || !next.api) {
      if (!import.meta.env.DEV) {
        setMembers([])
        setWorkstreams([])
        setLoading(false)
        setLoadError('Team Workflows needs a signed-in Justin or Sandy session.')
        return undefined
      }
      import('../lib/teamWorkflowsSeed.js').then((seed) => {
        if (cancelled) return
        setMembers(seed.seedTeamWorkflows())
        setWorkstreams(seed.seedSellingToAi())
        setLoading(false)
        setLoadError('')
      }).catch((error) => {
        if (cancelled) return
        setMembers([])
        setWorkstreams([])
        setLoadError(errorMessage(error, 'Could not load Team Workflows'))
        setLoading(false)
      })
      return () => {
        cancelled = true
      }
    }
    setLoading(true)
    setLoadError('')
    Promise.all([next.api.load(), next.api.loadAi()])
      .then(([data, aiRows]) => {
        if (cancelled || !aliveRef.current) return
        setMembers(Array.isArray(data) ? data : [])
        setWorkstreams(Array.isArray(aiRows) ? aiRows : [])
        setLoading(false)
      })
      .catch((error) => {
        if (cancelled || !aliveRef.current) return
        setMembers([])
        setWorkstreams([])
        setLoadError(errorMessage(error, 'Could not load Team Workflows'))
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [loadId, preview])

  const counts = useMemo(() => readinessCounts(members), [members])
  const statusLabel = mode === 'seed'
    ? 'Offline preview'
    : saveState.status === 'saving'
      ? 'Saving…'
      : saveState.status === 'saved'
        ? 'Saved'
        : saveState.status === 'error'
          ? saveState.message
          : ''

  const persist = (work, { onError, onSuccess } = {}) => {
    const api = apiRef.current
    if (modeRef.current !== 'remote' || !api) return
    setSaveState({ status: 'saving', message: '' })
    work(api)
      .then((result) => {
        if (!aliveRef.current) return
        onSuccess?.(result)
        setSaveState({ status: 'saved', message: '' })
      })
      .catch((error) => {
        if (!aliveRef.current) return
        onError?.(error)
        setSaveState({ status: 'error', message: errorMessage(error, 'Could not save Team Workflows') })
      })
  }

  const updateMember = (id, patch) => {
    setMembers((list) => applyMemberPatch(list, id, patch))
    persist((api) => api.updateMember(id, patch), {
      onError: () => setLoadId((value) => value + 1),
    })
  }

  const updateWorkstream = (id, patch) => {
    setWorkstreams((list) => list.map((row) => (row.id === id ? { ...row, ...patch } : row)))
    persist((api) => api.updateAi(id, patch), {
      onError: () => setLoadId((value) => value + 1),
    })
  }

  const updateWorkflow = (id, patch) => {
    const nextPatch = { ...patch }
    if (Object.prototype.hasOwnProperty.call(patch, 'workflow') && patch.workflow !== 'To fill in with Justin') {
      nextPatch.isPlaceholder = false
    }
    setMembers((list) => applyWorkflowPatch(list, id, nextPatch))
    persist((api) => api.updateWorkflow(id, nextPatch), {
      onError: () => setLoadId((value) => value + 1),
    })
  }

  const addPerson = (memberGroup = 'employee') => {
    const draft = blankMember(nextSortOrder(membersRef.current), memberGroup)
    if (modeRef.current !== 'remote' || !apiRef.current) {
      setMembers((list) => [...list, { ...draft, id: `local-member-${Date.now()}`, workflows: [] }])
      return
    }
    setSaveState({ status: 'saving', message: '' })
    apiRef.current.insertMember(draft)
      .then((created) => {
        if (!aliveRef.current) return
        setMembers((list) => [...list, created])
        setSaveState({ status: 'saved', message: '' })
      })
      .catch((error) => {
        if (!aliveRef.current) return
        setSaveState({ status: 'error', message: errorMessage(error, 'Could not add that person') })
      })
  }

  const addWorkflow = (member) => {
    const draft = blankWorkflow(member.id, nextSortOrder(member.workflows))
    if (modeRef.current !== 'remote' || !apiRef.current) {
      setMembers((list) => insertWorkflow(list, member.id, { ...draft, id: `local-workflow-${Date.now()}` }))
      return
    }
    setSaveState({ status: 'saving', message: '' })
    apiRef.current.insertWorkflow(draft)
      .then((created) => {
        if (!aliveRef.current) return
        setMembers((list) => insertWorkflow(list, member.id, created))
        setSaveState({ status: 'saved', message: '' })
      })
      .catch((error) => {
        if (!aliveRef.current) return
        setSaveState({ status: 'error', message: errorMessage(error, 'Could not add that workflow') })
      })
  }

  const confirmRemove = () => {
    const workflow = pendingRemove
    setPendingRemove(null)
    if (!workflow) return
    const previous = membersRef.current
    setMembers((list) => removeWorkflow(list, workflow.id))
    persist((api) => api.removeWorkflow(workflow.id), {
      onError: () => setMembers(previous),
    })
  }

  return (
    <div className="px-4 py-6 sm:px-6">
      <PageHeader
        title="Team Workflows & AI Agents"
        description="Each person's recurring work, and how an AI agent could take it over. Hours stay blank until known. Click a cell to edit."
        actions={
          <>
            <button
              type="button"
              onClick={() => addPerson('employee')}
              disabled={loading || Boolean(loadError)}
              className="rounded-lg bg-[#1644ED] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              Add employee
            </button>
            <button
              type="button"
              onClick={() => addPerson('contractor')}
              disabled={loading || Boolean(loadError)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 disabled:opacity-60"
            >
              Add contractor
            </button>
          </>
        }
      />

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-6" data-testid="team-workflows-summary">
        <SummaryCard label="Workflows listed" value={counts.total} testId="count-total" />
        <SummaryCard label="Ready now" value={counts.readyNow} testId="count-ready" />
        <SummaryCard label="Needs setup" value={counts.needsSetup} testId="count-setup" />
        <SummaryCard label="Keep human" value={counts.keepHuman} testId="count-human" />
        <SummaryCard label="In progress" value={counts.inProgress} testId="count-progress" />
        <SummaryCard label="Readiness not set" value={counts.unset} testId="count-unset" />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <p data-testid="team-workflows-people-count" className="text-sm text-slate-500">
          {members.length} people
        </p>
        {statusLabel ? (
          <p
            data-testid="team-workflows-status"
            aria-live="polite"
            className={`text-sm ${saveState.status === 'error' && mode !== 'seed' ? 'text-red-700' : 'text-slate-500'}`}
          >
            {statusLabel}
          </p>
        ) : null}
      </div>

      {loading ? (
        <div data-testid="team-workflows-loading" className="mt-4 rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center text-sm text-slate-500">
          Loading Team Workflows…
        </div>
      ) : null}

      {!loading && loadError ? (
        <div
          data-testid="team-workflows-load-error"
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => setLoadId((value) => value + 1)}
            className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium"
          >
            Try again
          </button>
        </div>
      ) : null}

      {!loading && !loadError ? (
        <div className="mt-5 space-y-8">
          <section data-testid="selling-to-ai" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="text-base font-semibold text-slate-900">Selling to AI agents</h2>
            <p className="mt-1 text-sm text-slate-500">
              Buyers increasingly ask ChatGPT and other AI assistants to shortlist and contact agencies.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[860px] border-separate border-spacing-0 text-sm">
                <thead>
                  <tr>
                    <th className={HEAD}>Workstream</th>
                    <th className={HEAD}>Owner</th>
                    <th className={HEAD}>AI agent plan</th>
                    <th className={HEAD}>Readiness</th>
                  </tr>
                </thead>
                <tbody>
                  {workstreams.map((row) => (
                    <tr key={row.id} data-testid="selling-to-ai-row">
                      <td className="min-w-[180px] border border-slate-200">
                        <Cell
                          value={row.title}
                          ariaLabel={`Workstream ${row.title}`}
                          placeholder="Workstream"
                          onSave={(value) => updateWorkstream(row.id, { title: value })}
                        />
                      </td>
                      <td className="min-w-[160px] border border-slate-200">
                        <Cell
                          value={row.owner}
                          ariaLabel={`Owner for ${row.title}`}
                          placeholder="Owner"
                          onSave={(value) => updateWorkstream(row.id, { owner: value })}
                        />
                      </td>
                      <td className="min-w-[280px] border border-slate-200">
                        <Cell
                          value={row.aiAgentPlan}
                          multiline
                          ariaLabel={`AI agent plan for ${row.title}`}
                          placeholder="AI agent plan"
                          onSave={(value) => updateWorkstream(row.id, { aiAgentPlan: value })}
                        />
                      </td>
                      <td className="min-w-[150px] border border-slate-200">
                        <ChoiceCell
                          value={row.readiness}
                          options={AUTOMATION_READINESS}
                          ariaLabel={`Readiness for ${row.title}`}
                          placeholder="Not set"
                          onSave={(value) => updateWorkstream(row.id, { readiness: value })}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          {MEMBER_GROUPS.map((group) => (
            <section key={group.key} data-testid={`team-workflows-group-${group.key}`}>
              <h2 className="text-base font-semibold text-slate-900">{group.label}</h2>
              <p className="mt-1 text-sm text-slate-500">
                {membersInGroup(members, group.key).length} {group.label.toLowerCase()}
              </p>
              <div className="mt-4 space-y-5">
          {membersInGroup(members, group.key).map((member) => (
            <section
              key={member.id}
              data-testid="team-workflows-card"
              data-member={member.name}
              data-group={member.memberGroup}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    {member.memberGroup === 'contractor' ? 'Contractor' : 'Employee'}
                  </p>
                  <Cell
                    value={member.name}
                    ariaLabel={`Name for ${member.name || 'new person'}`}
                    placeholder="Name"
                    onSave={(value) => updateMember(member.id, { name: value })}
                  />
                  <div className="mt-1 grid gap-2 sm:grid-cols-3">
                    <div>
                      <p className="px-2 text-xs font-medium uppercase tracking-wide text-slate-500">Role</p>
                      <Cell
                        value={member.roleTitle}
                        ariaLabel={`Role for ${member.name || 'new person'}`}
                        placeholder="Role"
                        onSave={(value) => updateMember(member.id, { roleTitle: value })}
                      />
                    </div>
                    <div>
                      <p className="px-2 text-xs font-medium uppercase tracking-wide text-slate-500">Email</p>
                      <Cell
                        value={member.email}
                        ariaLabel={`Email for ${member.name || 'new person'}`}
                        placeholder="Email"
                        onSave={(value) => updateMember(member.id, { email: value })}
                      />
                    </div>
                    <div>
                      <p className="px-2 text-xs font-medium uppercase tracking-wide text-slate-500">Notes</p>
                      <Cell
                        value={member.notes}
                        ariaLabel={`Notes for ${member.name || 'new person'}`}
                        placeholder="Notes"
                        onSave={(value) => updateMember(member.id, { notes: value })}
                      />
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => addWorkflow(member)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Add workflow
                </button>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="team-workflows-table w-full border-separate border-spacing-0 text-sm">
                  <thead>
                    <tr>
                      <th className={HEAD}>Workflow</th>
                      <th className={HEAD}>Frequency</th>
                      <th className={HEAD}>Tools used</th>
                      <th className={HEAD}>Hours / month</th>
                      <th className={HEAD}>AI agent plan</th>
                      <th className={HEAD}>Automation readiness</th>
                      <th className={HEAD}>Status</th>
                      <th className={HEAD}>Remove</th>
                    </tr>
                  </thead>
                  <tbody>
                    {member.workflows.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="border border-slate-200 px-3 py-4 text-slate-500">
                          No workflows yet. Add one to start planning.
                        </td>
                      </tr>
                    ) : member.workflows.map((workflow) => (
                      <tr
                        key={workflow.id}
                        data-testid="team-workflows-row"
                        className={workflow.isPlaceholder || workflow.isStarter ? 'team-workflows-placeholder' : 'bg-white'}
                      >
                        <td className="min-w-[220px] border border-slate-200">
                          <Cell
                            value={workflow.workflow}
                            multiline
                            ariaLabel={`Workflow for ${member.name}`}
                            placeholder="Workflow"
                            onSave={(value) => updateWorkflow(workflow.id, { workflow: value })}
                          />
                          {workflow.isStarter ? (
                            <p className="px-2 pb-2 text-xs text-slate-500">Starter assumption — confirm with Justin</p>
                          ) : null}
                        </td>
                        <td className="min-w-[140px] border border-slate-200">
                          <Cell
                            value={workflow.frequency}
                            ariaLabel={`Frequency for ${member.name}`}
                            placeholder="Frequency"
                            onSave={(value) => updateWorkflow(workflow.id, { frequency: value })}
                          />
                        </td>
                        <td className="min-w-[160px] border border-slate-200">
                          <Cell
                            value={workflow.toolsUsed}
                            multiline
                            ariaLabel={`Tools used for ${member.name}`}
                            placeholder="Tools used"
                            onSave={(value) => updateWorkflow(workflow.id, { toolsUsed: value })}
                          />
                        </td>
                        <td className="min-w-[130px] border border-slate-200">
                          <Cell
                            value={workflow.hoursPerMonth}
                            ariaLabel={`Hours per month for ${member.name}`}
                            placeholder="Blank until known"
                            onSave={(value) => updateWorkflow(workflow.id, { hoursPerMonth: value })}
                          />
                        </td>
                        <td className="min-w-[240px] border border-slate-200">
                          <Cell
                            value={workflow.aiAgentPlan}
                            multiline
                            ariaLabel={`AI agent plan for ${member.name}`}
                            placeholder="AI agent plan"
                            onSave={(value) => updateWorkflow(workflow.id, { aiAgentPlan: value })}
                          />
                        </td>
                        <td className="min-w-[150px] border border-slate-200">
                          <ChoiceCell
                            value={workflow.automationReadiness}
                            options={AUTOMATION_READINESS}
                            ariaLabel={`Automation readiness for ${member.name}`}
                            placeholder="Not set"
                            onSave={(value) => updateWorkflow(workflow.id, { automationReadiness: value })}
                          />
                        </td>
                        <td className="min-w-[150px] border border-slate-200">
                          <ChoiceCell
                            value={workflow.status}
                            options={WORKFLOW_STATUSES}
                            ariaLabel={`Status for ${member.name}`}
                            placeholder="Not set"
                            onSave={(value) => updateWorkflow(workflow.id, { status: value })}
                          />
                        </td>
                        <td className="border border-slate-200 px-2 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => setPendingRemove(workflow)}
                            className="inline-flex rounded-md p-2 text-red-600 hover:bg-red-50"
                            title="Remove workflow"
                            aria-label={`Remove workflow for ${member.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}

      {pendingRemove ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <p className="text-base font-semibold">Are you sure you want to remove this?</p>
            <p className="mt-2 text-sm text-slate-600">{pendingRemove.workflow || 'This workflow'}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setPendingRemove(null)} className="rounded-lg border px-3 py-2 text-sm">Cancel</button>
              <button type="button" onClick={confirmRemove} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white">Remove</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
