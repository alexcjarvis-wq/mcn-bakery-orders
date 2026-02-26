import { act, ActionKey } from './actions'
import { go } from './router'

type El = HTMLElement & { dataset: Record<string, string> }

export function wireGlobalClick() {
  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement | null
    if (!t) return
    const el = t.closest('[data-go],[data-act]') as El | null
    if (!el) return

    const to = el.dataset.go
    const a = el.dataset.act as ActionKey | undefined

    if (to) {
      e.preventDefault()
      go(to)
      return
    }

    if (a) {
      e.preventDefault()
      act(a)
    }
  })
}
