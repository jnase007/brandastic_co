import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import '../profitability.css'
import { ProfitabilityDashboard } from '../components/ProfitabilityDashboard'
import { profitRange } from '../lib/profitability'
import { cachedProfitability, fetchProfitability, profitabilityStaleMessage, staleProfitability } from '../lib/profitabilityCache'
import { applyProfitInputs, useLaborRateRows } from '../lib/laborRates'
import { useAuth } from '../contexts/AuthContext'

function clientSlugFromPath(pathname) {
  const parts = String(pathname || '').split('/').filter(Boolean)
  if (parts[0] !== 'profitability') return ''
  if (!parts[1] || parts[1] === 'team' || parts[1] === 'costs' || parts[1] === 'websites') return ''
  return parts[1]
}

export default function Profitability() {
  const { canSeePeople } = useAuth()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const slug = clientSlugFromPath(location.pathname)
  const [data, setData] = useState(() => cachedProfitability())
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')
  const { rows, overhead } = useLaborRateRows()
  const range = profitRange(searchParams.get('range') || undefined)

  useEffect(() => {
    let cancelled = false
    const cached = cachedProfitability() || staleProfitability()
    fetchProfitability()
      .then((body) => {
        if (!cancelled) {
          setData(body)
          setError('')
          setWarning('')
        }
      })
      .catch((err) => {
        if (cancelled) return
        const message = err.message || 'Could not load profitability'
        if (cached) {
          setData(cached)
          setWarning(profitabilityStaleMessage(message, cached))
          setError('')
        } else {
          setWarning('')
          setError(message)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (!data && !error) {
    return (
      <div className="pr-page">
        <div className="pr-panel">
          <h1>Marketing Retainers</h1>
          <p className="pr-note">Loading…</p>
        </div>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="pr-page">
        <div className="pr-panel">
          <h1>Marketing Retainers</h1>
          <p className="pr-note">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="px-7 pt-3 lg:hidden">
        <span className="flex gap-3">
          {canSeePeople ? <Link to="/people" className="text-sm font-medium text-[#1644ED]">People</Link> : null}
          <Link to="/profitability/websites" className="text-sm font-medium text-[#1644ED]">Websites</Link>
        </span>
      </div>
      <ProfitabilityDashboard
        extra={warning ? <p className="pr-stale" role="status">{warning}</p> : null}
        data={applyProfitInputs(data, rows, overhead)}
        view={slug ? 'client' : 'overview'}
        slug={slug || ''}
        range={range}
      />
    </>
  )
}
