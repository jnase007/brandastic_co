import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatCount } from '../analytics/AnalyticsVisuals'
import { adDateLabel, channelRows } from '../../lib/competitorChannelRows'

const ROTATE_MS = 4500

function sourceHref(row) {
  return row.libraryUrl || row.creativeUrl || row.videoUrl || ''
}

function copySnippet(row) {
  if (row.headline) return row.headline
  if (row.copy) return row.copy
  if (row.creativeUrl || row.videoUrl) return 'Copy shown in creative'
  return ''
}

function Creative({ row }) {
  if (row.creativeUrl) {
    return <img src={row.creativeUrl} alt="" className="max-h-full max-w-full object-contain" />
  }
  if (row.videoUrl) {
    return <video src={row.videoUrl} muted playsInline preload="metadata" className="pointer-events-none max-h-full max-w-full object-contain" />
  }
  return <span className="px-3 text-center text-xs text-slate-400">No creative image returned</span>
}

function ChannelRow({ meta, ads }) {
  const scroller = useRef(null)
  const hover = useRef(false)
  const pressing = useRef(false)
  const [paused, setPaused] = useState(false)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)
  const hold = (nextHover, nextPress) => {
    if (nextHover != null) hover.current = nextHover
    if (nextPress != null) pressing.current = nextPress
    setPaused(hover.current || pressing.current)
  }

  const syncEnds = () => {
    const el = scroller.current
    if (!el) return
    setAtStart(el.scrollLeft <= 4)
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4)
  }

  useEffect(() => {
    syncEnds()
  }, [ads.length])

  useEffect(() => {
    if (paused || ads.length < 2) return undefined
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (media.matches) return undefined
    const timer = window.setInterval(() => {
      const el = scroller.current
      if (!el) return
      const card = el.querySelector('[data-ad-card]')
      const step = (card?.getBoundingClientRect().width || 280) + 12
      const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8
      el.scrollTo({ left: end ? 0 : el.scrollLeft + step, behavior: 'smooth' })
    }, ROTATE_MS)
    return () => window.clearInterval(timer)
  }, [paused, ads.length])

  const nudge = (direction) => {
    const el = scroller.current
    if (!el) return
    const card = el.querySelector('[data-ad-card]')
    const step = (card?.getBoundingClientRect().width || 280) + 12
    el.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"
      aria-roledescription="carousel"
      aria-label={`${meta.label} ads`}
      onMouseEnter={() => hold(true)}
      onMouseLeave={() => hold(false)}
      onFocusCapture={() => hold(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) hold(false)
      }}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white ${meta.color}`}>{meta.label}</span>
          <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">{formatCount(ads.length)}</span>
        </div>
        <div className="flex gap-1">
          <button type="button" aria-label={`Previous ${meta.label} ads`} disabled={atStart} onClick={() => nudge(-1)} className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-700 disabled:opacity-30">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" aria-label={`Next ${meta.label} ads`} disabled={atEnd} onClick={() => nudge(1)} className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-700 disabled:opacity-30">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div
        ref={scroller}
        onScroll={syncEnds}
        onPointerDown={() => hold(null, true)}
        onPointerUp={() => hold(null, false)}
        onPointerCancel={() => hold(null, false)}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-1 touch-pan-x [-ms-overflow-style:none] [scrollbar-width:thin]"
      >
        {ads.map((row) => {
          const href = sourceHref(row)
          const name = row.advertiser || row.watchName || ''
          const snippet = copySnippet(row)
          return (
            <article key={`${row.watchId || ''}:${row.id}`} data-ad-card className="flex w-[240px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50 sm:w-[280px]">
              <div className="flex h-36 items-center justify-center bg-white p-2">
                <Creative row={row} />
              </div>
              <div className="flex flex-1 flex-col gap-1 p-3">
                <div className="flex flex-wrap items-center gap-1">
                  {row.isNew ? <span className="rounded-full bg-brand-orange px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">New</span> : null}
                  {name ? <p className="text-xs font-semibold text-slate-500">{name}</p> : null}
                </div>
                {snippet ? <p className="line-clamp-2 text-sm font-semibold text-slate-900">{snippet}</p> : null}
                <p className="text-[11px] text-slate-500">{adDateLabel(row)}</p>
                {row.headline && row.copy ? <p className="line-clamp-2 text-xs text-slate-600">{row.copy}</p> : null}
                {row.runDays != null ? <p className="text-[11px] font-semibold text-slate-500">{formatCount(row.runDays)} days running</p> : null}
                {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="mt-auto pt-1 text-sm font-semibold text-[#1644ED] hover:underline">View ad</a> : null}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default function ChannelRows({ ads, platforms }) {
  const rows = channelRows(ads, platforms)
  if (!rows.length) return <p className="text-sm text-slate-500">No ads match these filters.</p>
  return (
    <div className="flex flex-col gap-4">
      {rows.map((row) => (
        <ChannelRow key={row.id} meta={platforms.find((item) => item.id === row.id) || { id: row.id, label: row.id, color: 'bg-slate-600' }} ads={row.ads} />
      ))}
    </div>
  )
}
