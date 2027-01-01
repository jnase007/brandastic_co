import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { parseYearParam } from '../lib/yearFilter'

export function useYearParam() {
  const [params, setParams] = useSearchParams()
  const rawYear = params.get('year')
  const year = parseYearParam(rawYear)

  useEffect(() => {
    if (rawYear === year) return
    const next = new URLSearchParams(params)
    next.set('year', year)
    setParams(next, { replace: true })
  }, [params, rawYear, setParams, year])

  function setYear(nextYear) {
    const next = new URLSearchParams(params)
    next.set('year', parseYearParam(nextYear))
    setParams(next)
  }

  return [year, setYear]
}
