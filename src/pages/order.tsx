import React, { useEffect, useMemo, useState } from 'react'
import { addDoc, collection as col, collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { draftKey, loadSession } from '../lib/storage'
import { nextThursday, toISODate } from '../lib/date'
import { Shell } from '../ui/shell'
import type { OrderItem, Product } from '../lib/types'
import { incrementMonthlyDesserts } from "../lib/monthly"

const DESSERT_PRICE = 1.5

const UI = {
  panel: 'bg-[#0B213D] border border-white/10 rounded-2xl shadow-sm',
  panelPad: 'p-5',
  textMuted: 'text-white/65',
  divider: 'border-white/10',
  input:
    'w-full px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-[#C7A24B]/30',
  btnGold:
    'px-4 py-2 rounded-xl bg-[#C7A24B] text-[#071427] hover:bg-[#E7C872] transition disabled:opacity-40',
  btnGhost:
    'px-4 py-2 rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10 transition disabled:opacity-40',
  btnDark:
    'px-4 py-2 rounded-xl bg-black/30 text-white hover:bg-black/40 transition disabled:opacity-40',
}

function Stepper(props: { value: number; onChange: (v: number) => void }) {
  const [localValue, setLocalValue] = React.useState(String(props.value))

  React.useEffect(() => {
    setLocalValue(String(props.value))
  }, [props.value])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value

    if (raw === '') {
      setLocalValue('')
      return
    }

    if (!/^\d+$/.test(raw)) return

    setLocalValue(raw)
    props.onChange(parseInt(raw, 10))
  }

  function handleBlur() {
    if (localValue === '') {
      props.onChange(0)
      setLocalValue('0')
      return
    }

    const cleaned = String(parseInt(localValue, 10))
    setLocalValue(cleaned)
    props.onChange(parseInt(cleaned, 10))
  }

  return (
    <div className="flex items-center gap-2">
      <button
        className="w-9 h-9 rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10 transition"
        onClick={() => props.onChange(Math.max(0, props.value - 1))}
        type="button"
      >
        -
      </button>

      <input
        type="text"
        value={localValue}
        onChange={handleChange}
        onBlur={handleBlur}
        inputMode="numeric"
        className="w-16 h-9 text-center rounded-lg border border-white/15 bg-white/5 text-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#C7A24B]/30"
      />

      <button
        className="w-9 h-9 rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10 transition"
        onClick={() => props.onChange(props.value + 1)}
        type="button"
      >
        +
      </button>
    </div>
  )
}

export function OrderPage() {
  const session = loadSession()
  const venueId = session?.venueId || ''
  const venueName = session?.venueName || ''

  const thursday = useMemo(() => nextThursday(new Date()), [])
  const deliveryDate = useMemo(() => toISODate(thursday), [thursday])

  // Testing override. Set back to: useMemo(() => isCutoffPassed(new Date(), thursday), [thursday])
  const cutoffPassed = false

  const [products, setProducts] = useState<Product[]>([])
  const [qText, setQText] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  const [items, setItems] = useState<Record<string, OrderItem>>({})

  useEffect(() => {
    if (!venueId) return

    ;(async () => {
      const qy = query(
        collection(db, 'products'),
        where('isActive', '==', true),
        where('venues', 'array-contains', venueId)
      )

      const snap = await getDocs(qy)

      const list = snap.docs
        .map((d) => {
          const data = d.data() as any
          return {
            ...data,
            id: d.id, // id last so nothing overwrites it
          } as Product
        })
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))

      setProducts(list)
    })()
  }, [venueId])

  useEffect(() => {
    if (!venueId) return
    const k = draftKey(venueId, deliveryDate)
    const raw = localStorage.getItem(k)
    if (!raw) return
    try {
      const parsed = JSON.parse(raw) as { items: Record<string, OrderItem> }
      setItems(parsed.items || {})
    } catch {
      localStorage.removeItem(k)
    }
  }, [venueId, deliveryDate])

  function setQty(p: Product, qty: number) {
    setItems((prev) => {
      const next = { ...prev }
      if (qty <= 0) {
        delete next[p.id]
      } else {
        next[p.id] = { productId: p.id, name: p.name, qty }
      }
      return next
    })
  }

  function saveDraft() {
    if (!venueId) return
    const k = draftKey(venueId, deliveryDate)
    localStorage.setItem(k, JSON.stringify({ items }))
    setSaved('Saved')
    setTimeout(() => setSaved(''), 1200)
  }

  const basket = useMemo(() => Object.values(items).sort((a, b) => a.name.localeCompare(b.name)), [items])
  const dessertCount = useMemo(() => basket.reduce((s, it) => s + (it.qty || 0), 0), [basket])
  const dessertCost = useMemo(() => Math.round(dessertCount * DESSERT_PRICE * 100) / 100, [dessertCount])

  const filtered = useMemo(() => {
    const t = qText.trim().toLowerCase()
    if (!t) return products
    return products.filter((p) => p.name.toLowerCase().includes(t))
  }, [products, qText])

  async function finalSubmit() {
    if (cutoffPassed) return
    if (basket.length === 0) return
    if (!venueId) return

    setBusy(true)
    try {
      const now = Date.now()
      const payload = {
        venueId,
        venueName,
        deliveryDate,
        status: 'submitted' as const,
        items: basket,
        dessertCount,
        dessertCost,
        createdAt: now,
        submittedAt: now,
      }

      await addDoc(col(db, 'orders'), payload)
      
await incrementMonthlyDesserts(venueId, deliveryDate, dessertCount)

      localStorage.removeItem(draftKey(venueId, deliveryDate))
      setItems({})
      setSaved('Submitted')

      alert('Order confirmed and sent to bakery')

      // Return to login
      localStorage.removeItem('session')
      localStorage.removeItem('mcn-bakery-session')
      window.location.href = '/'
    } catch {
      setSaved('Submit failed')
      setTimeout(() => setSaved(''), 2000)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell title={`Order for ${deliveryDate}`}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <div className={`${UI.panel} ${UI.panelPad}`}>
            <div className="flex items-center gap-3">
              <input
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                placeholder="Search desserts"
                className={UI.input}
              />
              <button onClick={saveDraft} className={UI.btnGhost} type="button">
                Save
              </button>
            </div>

            <div className={`mt-3 text-sm ${UI.textMuted}`}>
              Venue: <span className="text-white/85">{venueName}</span>. Cutoff: Wednesday 14:00 for Thursday delivery.
            </div>

            {cutoffPassed ? (
              <div className="mt-3 p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-sm text-red-200">
                Ordering is closed for this Thursday.
              </div>
            ) : null}

            <div className={`mt-4 divide-y ${UI.divider}`}>
              {filtered.map((p) => {
                const qty = items[p.id]?.qty || 0
                return (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-white font-semibold truncate">{p.name}</div>
                      <div className={`text-sm ${UI.textMuted}`}>{p.unit}</div>
                    </div>
                    <Stepper value={qty} onChange={(v) => setQty(p, v)} />
                  </div>
                )
              })}
              {filtered.length === 0 ? <div className={`py-10 text-center text-sm ${UI.textMuted}`}>No desserts</div> : null}
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className={`sticky top-20 ${UI.panel} ${UI.panelPad}`}>
            <div className="flex items-center justify-between">
              <div className="text-lg font-semibold text-white">Basket</div>
              {saved ? (
                <div className="text-xs px-2 py-1 rounded-full border border-[#C7A24B]/40 bg-[#071427] text-[#E7C872]">
                  {saved}
                </div>
              ) : null}
            </div>

            <div className="mt-3 space-y-2 max-h-[55vh] overflow-auto pr-1">
              {basket.map((it) => (
                <div
                  key={it.productId}
                  className="flex items-center justify-between gap-2 border border-white/10 rounded-xl p-2 bg-white/5"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{it.name}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      className="w-8 h-8 rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10 transition"
                      onClick={() => {
                        const p = products.find((x) => x.id === it.productId)
                        if (!p) return
                        setQty(p, Math.max(0, it.qty - 1))
                      }}
                      type="button"
                    >
                      -
                    </button>

                    <div className="w-8 text-center font-semibold text-white">{it.qty}</div>

                    <button
                      className="w-8 h-8 rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10 transition"
                      onClick={() => {
                        const p = products.find((x) => x.id === it.productId)
                        if (!p) return
                        setQty(p, it.qty + 1)
                      }}
                      type="button"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}

              {basket.length === 0 ? <div className={`py-10 text-center text-sm ${UI.textMuted}`}>No items yet</div> : null}
            </div>

            <div className={`mt-4 border-t ${UI.divider} pt-3 text-sm`}>
              <div className="flex items-center justify-between">
                <div className={UI.textMuted}>Desserts</div>
                <div className="font-semibold text-white">{dessertCount}</div>
              </div>

              <div className="flex items-center justify-between mt-1">
                <div className={UI.textMuted}>Cost</div>
                <div className="font-semibold text-white">£{dessertCost.toFixed(2)}</div>
              </div>
            </div>

            <button
              disabled={busy || cutoffPassed || basket.length === 0}
              onClick={() => setConfirmOpen(true)}
              className={`mt-4 w-full px-4 py-3 ${UI.btnGold}`}
              type="button"
            >
              Submit order
            </button>
          </div>
        </div>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md bg-[#0B213D] border border-white/10 rounded-2xl p-6">
            <div className="text-lg font-semibold text-white mb-2">Confirm order</div>

            <div className={`text-sm ${UI.textMuted} mb-3`}>
              <span className="text-white/85">{venueName}</span>. Delivery <span className="text-white/85">{deliveryDate}</span>
            </div>

            <div className="max-h-60 overflow-auto space-y-2 mb-4">
              {basket.map((it) => (
                <div key={it.productId} className="flex justify-between text-sm border-b border-white/10 pb-1">
                  <div className="pr-3 text-white/90">{it.name}</div>
                  <div className="font-semibold text-white">{it.qty}</div>
                </div>
              ))}
            </div>

            <div className="flex justify-between text-sm mb-4">
              <div className={UI.textMuted}>Total desserts</div>
              <div className="font-semibold text-white">{dessertCount}</div>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setConfirmOpen(false)} className={`flex-1 ${UI.btnGhost}`} disabled={busy} type="button">
                Cancel
              </button>

              <button
                onClick={() => {
                  setConfirmOpen(false)
                  finalSubmit()
                }}
                className={`flex-1 ${UI.btnGold}`}
                disabled={busy}
                type="button"
              >
                Confirm order
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  )
}