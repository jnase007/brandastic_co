export const THEME_STORAGE_KEY = 'theme'
export const THEME_COOKIE = 'brandastic-theme'
export const DEFAULT_THEME = 'light'
const THEME_VALUES = ['light', 'dark', 'system']

export function isTheme(value) {
  return THEME_VALUES.includes(value)
}

function readCookie() {
  const match = document.cookie.match(/(?:^|; )brandastic-theme=(light|dark|system)(?:;|$)/)
  return match ? match[1] : null
}

/** Stored preference, or null when this browser has not chosen. */
export function readStoredTheme() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    if (isTheme(stored)) return stored
  } catch {
    /* private mode */
  }
  return readCookie()
}

export function resolveTheme(preference) {
  if (preference === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return preference === 'dark' ? 'dark' : 'light'
}

function writeCookie(preference) {
  document.cookie = `${THEME_COOKIE}=${preference}; path=/; max-age=31536000; SameSite=Lax`
}

function updateThemeColor(resolved) {
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#0f172a' : '#ffffff')
}

/**
 * Apply a theme preference to the document and persist it for this browser.
 * `userId` also writes the legacy per-user key so older readers stay in sync.
 */
export function applyTheme(preference, userId) {
  const pref = isTheme(preference) ? preference : DEFAULT_THEME
  const resolved = resolveTheme(pref)
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.dataset.theme = resolved
  root.style.colorScheme = resolved
  updateThemeColor(resolved)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, pref)
    if (userId) localStorage.setItem(`${THEME_STORAGE_KEY}:${userId}`, pref)
  } catch {
    /* private mode */
  }
  writeCookie(pref)
  window.dispatchEvent(new CustomEvent('brandastic-theme', { detail: { preference: pref, resolved } }))
  return { preference: pref, resolved }
}

export function toggleTheme(userId) {
  const resolved = resolveTheme(readStoredTheme() || DEFAULT_THEME)
  return applyTheme(resolved === 'dark' ? 'light' : 'dark', userId)
}
