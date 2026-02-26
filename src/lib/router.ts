export type RouteKey =
  | 'PIN'
  | 'ORDER'
  | 'ORDERS'
  | 'BAKERY'
  | 'LOGOUT'

export const ROUTES: Record<RouteKey, string> = {
  PIN: '/pin',
  ORDER: '/order',
  ORDERS: '/orders',
  BAKERY: '/bakery',
  LOGOUT: '/logout',
}

export function go(to: RouteKey | string) {
  const path = (ROUTES as any)[to] ?? to
  if (window.location.pathname === path) return
  window.history.pushState({}, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}
