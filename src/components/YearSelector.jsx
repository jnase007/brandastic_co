import { YEAR_OPTIONS, yearLabel } from '../lib/yearFilter'

export default function YearSelector({ value, onChange, className = '' }) {
  return (
    <label className={`inline-flex items-center gap-2 text-sm ${className}`}>
      <span className="sr-only">Year</span>
      <select
        aria-label="Year"
        data-testid="year-selector"
        className="h-9 rounded-lg border bg-white px-3 text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {YEAR_OPTIONS.map((year) => (
          <option key={year} value={year}>
            {yearLabel(year)}
          </option>
        ))}
      </select>
    </label>
  )
}
