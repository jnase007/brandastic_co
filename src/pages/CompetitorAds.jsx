import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Bell, Loader2 } from 'lucide-react'
import { KpiCard, formatCount } from '../components/analytics/AnalyticsVisuals'
import ChannelRows from '../components/competitor/ChannelRows'
import { fetchCompetitorAds, fetchWatchlist, saveWatchCompetitor } from '../lib/competitorAdsApi'
import { adDateLabel, adsEmptyMessage, competitorTimelines, filterChannelAds, isNewAd, startedRange } from '../lib/competitorChannelRows'

const SEEN_KEY = 'brandastic-competitor-ads-seen-at'

function readSeenCursor() {
  try {
    const raw = localStorage.getItem(SEEN_KEY)
    if (raw && Number.isFinite(Date.parse(raw))) return raw
  } catch { /* keep the 7-day window */ }
  return new Date(Date.now() - 7 * 86400000).toISOString()
}

const PLATFORMS = [
  { id: 'meta', label: 'Meta', color: 'bg-blue-600' },
  { id: 'google', label: 'Google', color: 'bg-amber-500' },
  { id: 'linkedin', label: 'LinkedIn', color: 'bg-sky-700' },
  { id: 'tiktok', label: 'TikTok', color: 'bg-slate-700' },
]

function platformMeta(id) {
  return PLATFORMS.find((item) => item.id === id) || { id, label: id, color: 'bg-slate-600' }
}

export default function CompetitorAds() {
  const [list, setList] = useState({ status: 'loading', competitors: [] })
  const [selectedId, setSelectedId] = useState('power-digital')
  const [draft, setDraft] = useState({ name: '', domain: '', tag: '' })
  const [reportState, setReportState] = useState({ status: 'idle' })
  const [platform, setPlatform] = useState('all')
  const [activeOnly, setActiveOnly] = useState(false)
  const [saving, setSaving] = useState(false)
  const [view, setView] = useState('channels')
  const [competitorFilter, setCompetitorFilter] = useState('power-digital')
  const [bundle, setBundle] = useState({})
  const [startedPreset, setStartedPreset] = useState('any')
  const [startedFrom, setStartedFrom] = useState('')
  const [startedTo, setStartedTo] = useState('')
  const [seenAt, setSeenAt] = useState(readSeenCursor)
  const [bellOpen, setBellOpen] = useState(false)

  useEffect(() => {
    const previous = document.title
    document.title = 'Competitor ads'
    return () => { document.title = previous }
  }, [])

  useEffect(() => {
    let active = true
    fetchWatchlist().then((result) => { if (active) setList(result.status === 'ready' ? result : { status: result.status, competitors: [] }) })
    return () => { active = false }
  }, [])

  const selected = (list.competitors || []).find((row) => row.id === selectedId) || list.competitors?.[0] || null

  useEffect(() => {
    if (!selected) return undefined
    let active = true
    setReportState({ status: 'loading' })
    fetchCompetitorAds(selected).then((result) => { if (active) setReportState(result) })
    return () => { active = false }
  }, [selected?.id, selected?.domain])

  useEffect(() => {
    const competitors = (list.competitors || []).filter((row) => row.id !== selected?.id)
    if (!competitors.length) return undefined
    let active = true
    competitors.forEach((competitor) => {
      fetchCompetitorAds(competitor).then((result) => {
        if (active) setBundle((prev) => ({ ...prev, [competitor.id]: result }))
      })
    })
    return () => { active = false }
  }, [list.competitors, selected?.id])

  const chooseCompetitor = (id) => {
    setCompetitorFilter(id)
    if (id !== 'all') setSelectedId(id)
  }

  const report = reportState.status === 'ready' ? reportState.report : null
  const loadedAds = useMemo(() => {
    const rows = []
    for (const competitor of list.competitors || []) {
      const result = competitor.id === selected?.id && report
        ? { status: 'ready', report }
        : bundle[competitor.id]
      if (result?.status !== 'ready') continue
      for (const ad of result.report.ads || []) {
        rows.push({ ...ad, watchId: competitor.id, watchName: competitor.name })
      }
    }
    return rows
  }, [list.competitors, selected?.id, report, bundle])
  const started = useMemo(
    () => startedRange(startedPreset, { from: startedFrom, to: startedTo }),
    [startedPreset, startedFrom, startedTo],
  )
  const flaggedAds = useMemo(
    () => loadedAds.map((ad) => ({ ...ad, isNew: isNewAd(ad, seenAt) })),
    [loadedAds, seenAt],
  )
  const channelAds = useMemo(
    () => filterChannelAds(flaggedAds, { competitorId: competitorFilter, platform, activeOnly, started }),
    [flaggedAds, competitorFilter, platform, activeOnly, started],
  )
  const selectionTotal = useMemo(
    () => filterChannelAds(flaggedAds, { competitorId: competitorFilter }).length,
    [flaggedAds, competitorFilter],
  )
  const timelines = useMemo(
    () => competitorTimelines(filterChannelAds(flaggedAds, { competitorId: competitorFilter })),
    [flaggedAds, competitorFilter],
  )
  const newAds = useMemo(
    () => filterChannelAds(flaggedAds, { competitorId: competitorFilter }).filter((ad) => ad.isNew),
    [flaggedAds, competitorFilter],
  )
  const scopedName = competitorFilter === 'all'
    ? ''
    : ((list.competitors || []).find((row) => row.id === competitorFilter)?.name || selected?.name || '')
  const emptyMessage = adsEmptyMessage({ name: scopedName, total: selectionTotal, visible: channelAds.length })
  const missingNames = (list.competitors || []).filter((competitor) => {
    const result = competitor.id === selected?.id && report ? { status: 'ready', report } : bundle[competitor.id]
    if (result?.status !== 'ready') return false
    return !loadedAds.some((ad) => ad.watchId === competitor.id)
  }).map((competitor) => competitor.name)
  const longest = useMemo(() => {
    const ranked = channelAds.filter((row) => row.runDays != null).sort((a, b) => b.runDays - a.runDays)
    return ranked[0] || null
  }, [channelAds])

  if (list.status === 'unauthorized' || reportState.status === 'unauthorized') return <Navigate to="/login" replace />

  return (
    <div className="min-h-full min-w-0 bg-[#f6f7fb] px-4 py-6 lg:px-8">
      <div className="mx-auto flex w-full min-w-0 max-w-[1200px] flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-orange">Marketing</p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Competitor ads</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">Public ad libraries only. Empty and unavailable sources stay empty. Nothing on this page is a sample ad.</p>
          </div>
          <div className="relative">
            <button type="button" onClick={() => setBellOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm" aria-expanded={bellOpen}>
              <Bell className="h-4 w-4" />
              New ads
              <span className="rounded-full bg-slate-900 px-1.5 text-[11px] text-white">{formatCount(newAds.length)}</span>
            </button>
            {bellOpen ? (
              <div className="absolute right-0 z-20 mt-2 w-[min(100vw-2rem,22rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">New since {new Date(seenAt).toLocaleDateString()}</p>
                  <button type="button" onClick={() => { const now = new Date().toISOString(); try { localStorage.setItem(SEEN_KEY, now) } catch { /* the badge still clears in this tab */ } setSeenAt(now); setBellOpen(false) }} className="text-xs font-semibold text-[#1644ED] hover:underline">Mark all seen</button>
                </div>
                {newAds.length ? (
                  <ul className="mt-2 max-h-72 space-y-2 overflow-auto">
                    {newAds.slice(0, 12).map((ad) => (
                      <li key={`${ad.watchId || ''}:${ad.id}`} className="rounded-lg border border-slate-100 p-2">
                        <p className="text-xs font-semibold text-slate-500">{ad.watchName || ad.advertiser} · {platformMeta(ad.platform).label}</p>
                        <p className="text-sm font-semibold text-slate-900">{ad.headline || ad.copy || 'Copy shown in creative'}</p>
                        <p className="text-[11px] text-slate-500">{adDateLabel(ad)}</p>
                      </li>
                    ))}
                    {newAds.length > 12 ? <li className="text-xs text-slate-500">And {formatCount(newAds.length - 12)} more.</li> : null}
                  </ul>
                ) : <p className="mt-2 text-sm text-slate-500">No new stored ads since your last visit.</p>}
              </div>
            ) : null}
          </div>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap gap-2">
            {(list.competitors || []).map((row) => (
              <button key={row.id} type="button" onClick={() => chooseCompetitor(row.id)} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${competitorFilter === row.id ? 'border-brand-orange bg-orange-50 text-orange-800' : 'border-slate-200 text-slate-700'}`}>
                {row.name}
                {row.tag ? <span className="ml-2 text-[11px] font-medium uppercase tracking-wide text-slate-400">{row.tag}</span> : null}
              </button>
            ))}
          </div>
          <form className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end" onSubmit={async (event) => {
            event.preventDefault()
            setSaving(true)
            const result = await saveWatchCompetitor(draft)
            setSaving(false)
            if (result.status === 'ready') {
              setDraft({ name: '', domain: '', tag: '' })
              const next = await fetchWatchlist()
              if (next.status === 'ready') {
                setList(next)
                setSelectedId(result.competitor?.id || selectedId)
              }
            }
          }}>
            <label className="text-xs font-semibold text-slate-500">Competitor<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="mt-1 block h-9 rounded-full border border-slate-200 px-3 text-sm" placeholder="Name" /></label>
            <label className="text-xs font-semibold text-slate-500">Domain<input value={draft.domain} onChange={(event) => setDraft({ ...draft, domain: event.target.value })} className="mt-1 block h-9 rounded-full border border-slate-200 px-3 text-sm" placeholder="example.com" /></label>
            <label className="text-xs font-semibold text-slate-500">Tag<input value={draft.tag} onChange={(event) => setDraft({ ...draft, tag: event.target.value })} className="mt-1 block h-9 rounded-full border border-slate-200 px-3 text-sm" placeholder="Schools" /></label>
            <button type="submit" disabled={saving} className="h-9 rounded-full bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save competitor'}</button>
          </form>
          {selected ? <p className="mt-3 text-xs text-slate-500">Matched domain {selected.domain}{selected.facebookUrl ? ` · Facebook ${selected.facebookUrl}` : ''}{selected.linkedinUrl ? ` · LinkedIn ${selected.linkedinUrl}` : ''}</p> : null}
        </section>

        {reportState.status === 'loading' || list.status === 'loading' ? <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading public ad libraries…</p> : null}
        {reportState.status === 'error' ? <p className="text-sm font-semibold text-red-700">{reportState.error}</p> : null}

        {report ? (
          <>
            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard label="Ads found" value={formatCount(channelAds.length)} hint={scopedName || 'All competitors'} />
              <KpiCard label="Active ads" value={formatCount(channelAds.filter((row) => row.active).length)} />
              <KpiCard label="Platforms with ads" value={formatCount(PLATFORMS.filter((item) => channelAds.some((row) => row.platform === item.id)).length)} hint={PLATFORMS.map((item) => `${item.label} ${channelAds.filter((row) => row.platform === item.id).length}`).join(' · ')} />
              <KpiCard label="Longest-running ad" value={longest?.runDays == null ? '—' : `${formatCount(longest.runDays)}d`} hint={longest ? `${platformMeta(longest.platform).label} · ${longest.advertiser || selected?.name}` : 'No dated ads'} />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {PLATFORMS.map((item) => {
                const block = report.platforms[item.id]
                return (
                  <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white ${item.color}`}>{item.label}</span>
                      <span className="text-xs font-semibold text-slate-500">{block?.ads?.length ? `${block.ads.length} ads` : ''}</span>
                    </div>
                    {block?.notice ? <p className="mt-2 text-sm text-slate-400">{block.notice}</p> : null}
                    {block?.reason ? <p className="mt-2 text-sm text-slate-600">{block.reason}</p> : null}
                    {block?.matched?.domain || block?.matched?.advertiser ? <p className="mt-1 text-xs text-slate-400">Matched {block.matched.advertiser || ''} {block.matched.domain || block.matched.query || block.matched.keyword || ''}</p> : null}
                  </article>
                )
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5">
                <button type="button" aria-pressed={view === 'channels'} onClick={() => setView('channels')} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${view === 'channels' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>Channels</button>
                <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${view === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>List</button>
              </div>
              <label htmlFor="channel-competitor" className="text-xs font-semibold text-slate-500">Competitor
                <select id="channel-competitor" value={competitorFilter} onChange={(event) => chooseCompetitor(event.target.value)} className="ml-2 h-9 rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800">
                  <option value="all">All competitors</option>
                  {(list.competitors || []).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-500">Platform
                <select value={platform} onChange={(event) => setPlatform(event.target.value)} className="ml-2 h-9 rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800">
                  <option value="all">All</option>
                  {PLATFORMS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input type="checkbox" checked={activeOnly} onChange={(event) => setActiveOnly(event.target.checked)} />
                Active only
              </label>
              <label className="text-xs font-semibold text-slate-500">Started running
                <select value={startedPreset} onChange={(event) => setStartedPreset(event.target.value)} className="ml-2 h-9 rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800">
                  <option value="any">Any time</option>
                  <option value="7">Last 7 days</option>
                  <option value="30">Last 30 days</option>
                  <option value="90">Last 90 days</option>
                  <option value="year">This year</option>
                  <option value="custom">Custom</option>
                </select>
              </label>
              {startedPreset === 'custom' ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                  <input type="date" aria-label="Started from" value={startedFrom} onChange={(event) => setStartedFrom(event.target.value)} className="h-9 rounded-full border border-slate-200 px-2 text-sm" />
                  to
                  <input type="date" aria-label="Started to" value={startedTo} onChange={(event) => setStartedTo(event.target.value)} className="h-9 rounded-full border border-slate-200 px-2 text-sm" />
                </span>
              ) : null}
            </div>
            {timelines.length ? (
              <div className="flex flex-wrap gap-2">
                {timelines.map((item) => (
                  <p key={item.id} className="rounded-full bg-white px-3 py-1 text-xs text-slate-600 shadow-sm">
                    {item.name}: first ad seen {item.first || '—'}
                  </p>
                ))}
              </div>
            ) : null}
            {emptyMessage ? <p className="text-sm font-semibold text-slate-600">{emptyMessage}</p> : null}
            {competitorFilter === 'all' && missingNames.length ? <p className="text-sm text-slate-500">No ads pulled yet for {missingNames.join(', ')}.</p> : null}
            {view === 'channels' && channelAds.length ? <ChannelRows ads={channelAds} platforms={PLATFORMS} /> : null}
            {view === 'list' && channelAds.length ? (
              <div className="grid min-w-0 auto-rows-fr items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {channelAds.map((row) => {
                  const meta = platformMeta(row.platform)
                  const fullSize = row.creativeUrl || row.videoUrl || row.libraryUrl
                  return (
                    <article key={`${row.watchId || ''}:${row.id}`} className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                      {row.creativeUrl ? (
                        <a href={fullSize} target="_blank" rel="noopener noreferrer" className="flex h-72 w-full shrink-0 items-center justify-center bg-slate-50 p-3" title="Open full size">
                          <img src={row.creativeUrl} alt={row.headline || row.advertiser || ''} className="max-h-full max-w-full object-contain" />
                        </a>
                      ) : row.videoUrl ? <a href={row.videoUrl} target="_blank" rel="noopener noreferrer" className="flex h-72 w-full shrink-0 items-center justify-center bg-slate-50 text-sm font-semibold text-[#1644ED]">Play video</a> : <div className="flex h-72 w-full shrink-0 items-center justify-center bg-slate-50 text-xs text-slate-400">No creative image returned</div>}
                      <div className="flex flex-1 flex-col gap-2 p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white ${meta.color}`}>{meta.label}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${row.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{row.active ? 'Active' : 'Not active'}</span>
                          {row.isNew ? <span className="rounded-full bg-brand-orange px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">New</span> : null}
                          {row.runDays != null ? <span className="text-[11px] font-semibold text-slate-500">{formatCount(row.runDays)} days</span> : null}
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{row.headline || row.advertiser || row.watchName || selected?.name}</p>
                        {row.headline && row.advertiser ? <p className="text-xs text-slate-500">{row.advertiser}</p> : null}
                        {row.copy ? <p className="text-sm text-slate-600">{row.copy}</p> : row.creativeUrl ? <p className="text-sm text-slate-400">Copy shown in creative</p> : null}
                        {row.cta ? <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{row.cta}</p> : null}
                        <p className="text-[11px] text-slate-400">{adDateLabel(row)} · {row.startedAt || '—'} → {row.endedAt || '—'}{row.format ? ` · ${row.format}` : ''}{row.impressionsRange ? ` · ${row.impressionsRange}` : ''}</p>
                        <p className="text-[11px] font-semibold text-slate-500">{row.source || 'public'} · last pulled {row.fetchedAt ? new Date(row.fetchedAt).toLocaleString() : '—'}</p>
                        {row.libraryUrl ? <a href={row.libraryUrl} target="_blank" rel="noopener noreferrer" className="mt-auto text-sm font-semibold text-[#1644ED] hover:underline">View in library</a> : null}
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : null}
            <p className="text-[11px] text-slate-400">Live cards come from public libraries. Stored cards come from competitor_ad_snapshots (proxy, adspirer, or public) and are merged by platform and ad id. Company matching follows ad-library-mcp (MIT). ScrapeCreators is optional and unused unless SCRAPECREATORS_API_KEY is set.</p>
          </>
        ) : null}
      </div>
    </div>
  )
}
