import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import '../profitability.css'
import { TeamDashboard } from '../components/TeamDashboard'
import { useAuth } from '../contexts/AuthContext'
import { cachedTeam, fetchTeam } from '../lib/profitabilityCache'
import { applyProfitInputs, useLaborRateRows } from '../lib/laborRates'
import { resolveTeamQuery } from '../lib/teamMonths.js'

function todayInLosAngeles() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date())
}

export default function ProfitabilityTeam() {
  const { member } = useParams()
  const [searchParams] = useSearchParams()
  const { isAdmin } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')
  const { rows, overhead } = useLaborRateRows()
  const client = searchParams.get('client') || undefined
  const asOf = data?.bounds?.asOf || todayInLosAngeles()
  const fetchFrom = resolveTeamQuery(
    {
      range: searchParams.get('range') || 'month',
      from: searchParams.get('from') || '',
      to: searchParams.get('to') || '',
    },
    asOf
  ).fetchFrom

  useEffect(() => {
    let cancelled = false
    const cached = cachedTeam(fetchFrom)
    setData(cached)
    setWarning('')
    setError('')
    fetchTeam(fetchFrom)
      .then((body) => {
        if (!cancelled) {
          setData(body)
          setError('')
          setWarning('')
        }
      })
      .catch((err) => {
        if (cancelled) return
        const message = err.message || 'Could not load team'
        if (cached) setWarning(message)
        else setError(message)
      })
    return () => {
      cancelled = true
    }
  }, [fetchFrom])

  if (!data && !error) {
    return (
      <div className="pr-page">
        <div className="pr-panel">
          <h1>Team Performance</h1>
          <p className="pr-note">Loading…</p>
        </div>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="pr-page">
        <div className="pr-panel">
          <h1>Team Performance</h1>
          <p className="pr-note">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <TeamDashboard
      extra={warning ? <p className="pr-note">{warning}. Showing the last hours that loaded.</p> : null}
      data={applyProfitInputs(data, rows, overhead)}
      view={member ? 'person' : 'overview'}
      member={member}
      range="month"
      client={client}
      showMoney={isAdmin}
    />
  )
}
