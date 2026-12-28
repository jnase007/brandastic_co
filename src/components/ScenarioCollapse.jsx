export default function ScenarioCollapse({ title, children }) {
  return (
    <details className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <summary className="cursor-pointer list-none px-5 py-4 text-base font-semibold text-slate-900 dark:text-slate-50">
        {title}
      </summary>
      <div className="border-t border-slate-200 px-0 pb-1 dark:border-slate-700">
        {children}
      </div>
    </details>
  )
}
