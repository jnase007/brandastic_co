import { useLocation } from 'react-router-dom'
import { cn } from '../lib/utils'
import { getNavSection, sectionAccentVars, sectionForPath } from '../lib/navSections'

export function NavSectionHeading({ group, className }) {
  const section = getNavSection(group)
  return (
    <p
      data-nav-section={group}
      className={cn('nav-section-heading', className)}
      style={section ? sectionAccentVars(group) : undefined}
    >
      {group}
    </p>
  )
}

export function SectionPageAccent() {
  const { pathname } = useLocation()
  const group = sectionForPath(pathname)
  const section = getNavSection(group)
  if (!section) return null
  return (
    <div
      data-section-page-accent={group}
      className="section-page-accent"
      style={sectionAccentVars(group)}
      aria-hidden="true"
    />
  )
}
