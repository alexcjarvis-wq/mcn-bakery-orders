import { clearSession } from './storage'
import { go } from './router'

export type ActionKey =
  | 'logout'
  | 'goPin'
  | 'goOrder'
  | 'goOrders'
  | 'goBakery'

export const ACTION_KEYS: Record<ActionKey, ActionKey> = {
  logout: 'logout',
  goPin: 'goPin',
  goOrder: 'goOrder',
  goOrders: 'goOrders',
  goBakery: 'goBakery',
}

export function act(key: ActionKey) {
  switch (key) {
    case 'logout':
      clearSession()
      go('PIN')
      return
    case 'goPin':
      go('PIN')
      return
    case 'goOrder':
      go('ORDER')
      return
    case 'goOrders':
      go('ORDERS')
      return
    case 'goBakery':
      go('BAKERY')
      return
  }
}
