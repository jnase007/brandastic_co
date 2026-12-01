export const ACCESS_MANAGERS = ['justin@brandastic.com', 'sandy@brandastic.com']

export const COMPANY_FINANCIAL_EMAILS = [
  'justin@brandastic.com',
  'sandy@brandastic.com',
]

export const PAGE_AREAS = [
  { key: 'profitability', label: 'Marketing Retainers' },
  { key: 'score_card', label: 'Score Card' },
  { key: 'people', label: 'People' },
]

function emailOf(user, profile) {
  return String(user?.email || profile?.email || '').trim().toLowerCase()
}

export function isJustinOrSandy(user, profile) {
  return COMPANY_FINANCIAL_EMAILS.includes(emailOf(user, profile))
}

export function isAccessManager(user, profile) {
  const email = emailOf(user, profile)
  return ACCESS_MANAGERS.includes(email) || profile?.role === 'admin'
}

export function canViewCompanyFinancials(user, profile) {
  return isJustinOrSandy(user, profile)
}

export function hasAreaAccess(user, profile, key) {
  const email = emailOf(user, profile)
  if (!email) return false
  const onTeam = profile?.role === 'team' || profile?.role === 'admin'
  if (key === 'people') return isJustinOrSandy(user, profile)
  if ((key === 'score_card' || key === 'profitability') && onTeam) return true
  if (isAccessManager(user, profile)) return true
  const access = profile?.page_access
  if (access && Object.prototype.hasOwnProperty.call(access, key)) return access[key] === true
  if (key === 'score_card' && (email.startsWith('aaron@') || email.startsWith('erin@'))) return true
  return false
}

export async function savePageAccess(supabase, userId, pageAccess) {
  return supabase.from('profiles').update({ page_access: pageAccess }).eq('id', userId)
}
