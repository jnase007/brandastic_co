import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import '../profitability.css'
import { TeamDashboard } from '../components/TeamDashboard'
import { useAuth } from '../contexts/AuthContext'
import { teamRange } from '../lib/team'
import { cachedTeam, fetchTeam } from '../lib/profitabilityCache'
import { applyProfitInputs, useLaborRateRows } from '../lib/laborRates'

export default function ProfitabilityTeam() {
  const { member } = useParams()
  const [searchParams] = useSearchParams()
  const { isAdmin } = useAuth()
  const hoursFrom = searchParams.get('hoursFrom') || ''
  const [data, setData] = useState(() => cachedTeam(hoursFrom))
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')
  const { rows, overhead } = useLaborRateRows()
  const range = teamRange(searchParams.get('range') || undefined)
  const client = searchParams.get('client') || undefined

  useEffect(() => {
    let cancelled = false
    const cached = cachedTeam(hoursFrom)
    setData(cached)
    setWarning('')
    setError('')
    fetchTeam(hoursFrom)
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
  }, [hoursFrom])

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
      range={range}
      client={client}
      showMoney={isAdmin}
    />
  )
}
