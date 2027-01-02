// One accent color per simple-nav section. New pages inherit by path prefix.

export const NAV_SECTION_ORDER = ['Sales', 'Delivery', 'Ops', 'Company', 'Education', 'Team']

export const NAV_SECTIONS = {
  Sales: {
    key: 'Sales',
    color: '#C2410C',
    colorDark: '#FB923C',
  },
  Delivery: {
    key: 'Delivery',
    color: '#0F766E',
    colorDark: '#2DD4BF',
  },
  Ops: {
    key: 'Ops',
    color: '#1D4ED8',
    colorDark: '#60A5FA',
  },
  Company: {
    key: 'Company',
    color: '#6D28D9',
    colorDark: '#A78BFA',
  },
  Education: {
    key: 'Education',
    color: '#A16207',
    colorDark: '#FBBF24',
  },
  Team: {
    key: 'Team',
    color: '#BE185D',
    colorDark: '#F472B6',
  },
}

// Longest prefix wins. Nested routes such as /strategy/education-ads stay in Company.
const PATH_PREFIXES = [
  ['/profitability/team', 'Team'],
  ['/profitability/websites', 'Delivery'],
  ['/profitability', 'Delivery'],
  ['/score-card', 'Sales'],
  ['/leads', 'Sales'],
  ['/deals', 'Sales'],
  ['/analytics', 'Sales'],
  ['/competitor-ads', 'Sales'],
  ['/rfps', 'Sales'],
  ['/tam', 'Sales'],
  ['/estimator', 'Sales'],
  ['/hosting', 'Delivery'],
  ['/feature-list', 'Ops'],
  ['/mission', 'Company'],
  ['/strategy', 'Company'],
  ['/company', 'Company'],
  ['/ideal-target-client', 'Company'],
  ['/brand-care', 'Company'],
  ['/announcements', 'Company'],
  ['/financials', 'Company'],
  ['/education', 'Education'],
  ['/new_admin', 'Team'],
  ['/billing', 'Team'],
  ['/people', 'Team'],
  ['/scenarios', 'Team'],
  ['/working', 'Team'],
  ['/org-structure', 'Team'],
  ['/admin', 'Team'],
  ['/workflows', 'Team'],
  ['/team/workflows', 'Team'],
].sort((a, b) => b[0].length - a[0].length)

export function getNavSection(group) {
  return NAV_SECTIONS[group] || null
}

export function sectionForPath(pathname) {
  const path = String(pathname || '').split('?')[0].split('#')[0]
  if (!path) return null
  for (const [prefix, section] of PATH_PREFIXES) {
    if (path === prefix || path.startsWith(`${prefix}/`)) return section
  }
  return null
}

export function sectionAccentVars(group) {
  const section = getNavSection(group)
  if (!section) return undefined
  return {
    '--section-accent': section.color,
    '--section-accent-dark': section.colorDark,
  }
}
