import { useEffect } from 'react'
import { ExternalLink } from 'lucide-react'
import { proposals } from '../data/proposals'

export default function Proposals() {
  useEffect(() => {
    const previous = document.title
    document.title = 'Proposals'
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <div className="min-h-full bg-[#f6f7fb] px-4 py-6 lg:px-8">
      <div className="mx-auto w-full max-w-xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-orange">Sales</p>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Proposals</h1>
        <ul className="mt-6 space-y-1" data-testid="proposal-list">
          {proposals.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] items-center justify-between gap-3 rounded-lg px-2 text-base font-semibold text-[#1644ED] hover:bg-white hover:underline"
              >
                {item.client}
                <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
