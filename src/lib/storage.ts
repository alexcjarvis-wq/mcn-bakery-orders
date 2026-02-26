const KEY = 'mcn_orders_state_v1'

export type SessionState = {
  venueId: string
  venueName: string
  role: 'venue' | 'bakery'
}

export function loadSession(): SessionState | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    return JSON.parse(raw) as SessionState
  } catch {
    return null
  }
}

export function saveSession(s: SessionState) {
  localStorage.setItem(KEY, JSON.stringify(s))
}

export function clearSession() {
  localStorage.removeItem(KEY)
}

export function draftKey(venueId: string, deliveryDate: string) {
  return `mcn_draft_${venueId}_${deliveryDate}`
}
