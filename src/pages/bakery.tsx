import React, { useEffect, useMemo, useState } from 'react'
import { collection, deleteDoc, doc, getDoc, getDocs, query, where } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { nextThursday, toISODate } from '../lib/date'
import { Shell } from '../ui/shell'

type Order = {
  id: string
  venueId: string
  venueName: string
  deliveryDate: string
  items: { productId: string; name: string; qty: number }[]
  dessertCount: number
  dessertCost: number
}

const HEAD_CHEF_EMAIL = "alsebayuk@yahoo.co.uk"

const VENUES = [
  { id: 'parlour', name: 'The Parlour' },
  { id: 'marshall_meadows', name: 'Marshall Meadows' },
  { id: 'shotton_grange', name: 'Shotton Grange' },
]

const UI = {
  panel: 'bg-[#0B213D] border border-white/10 rounded-2xl shadow-sm',
  panelPad: 'p-6',
  textMuted: 'text-white/65',
  btnVenueOn: 'bg-[#C7A24B] text-[#071427] border-[#C7A24B]',
  btnVenueOff: 'bg-white/5 text-white border-white/15 hover:bg-white/10',
  btnGhost: 'px-4 py-2 rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10 transition',
  btnDanger: 'px-4 py-2 rounded-xl bg-red-600 text-white hover:bg-red-500 transition',
}

function monthKeyFromISO(isoDate: string) {
  return isoDate.slice(0, 7)
}

function buildEmailSubject(monthKey: string) {
  return `Monthly dessert transfers ${monthKey}`
}

function buildEmailBody(monthKey: string, totals: Record<string, number>) {
  const lines: string[] = []
  lines.push(`Monthly dessert transfers`)
  lines.push(`Month: ${monthKey}`)
  lines.push(``)
  lines.push(`Totals by venue`)

  VENUES.forEach(v => {
    const n = Number(totals[v.id] || 0)
    lines.push(`${v.name}: ${n}`)
  })

  const grand = VENUES.reduce((s, v) => s + Number(totals[v.id] || 0), 0)

  lines.push(``)
  lines.push(`Grand total: ${grand}`)
  lines.push(``)
  lines.push(`Sent from MCN Bakery Orders`)

  return lines.join("\n")
}

function buildCSV(monthKey: string, totals: Record<string, number>) {
  const rows: string[] = []
  rows.push("month,venueId,venueName,desserts")

  VENUES.forEach(v => {
    const n = Number(totals[v.id] || 0)
    rows.push(`${monthKey},${v.id},"${v.name.replaceAll('"', '""')}",${n}`)
  })

  return rows.join("\n")
}

function downloadFile(filename: string, content: string, mime = "text/plain") {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function BakeryPage() {
  const thursday = useMemo(() => nextThursday(new Date()), [])
  const deliveryDate = useMemo(() => toISODate(thursday), [thursday])
  const monthKey = monthKeyFromISO(deliveryDate)

  const [selectedVenue, setSelectedVenue] = useState<string>(VENUES[0].id)
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(false)
  const [monthTotals, setMonthTotals] = useState<Record<string, number>>({})
  const [msg, setMsg] = useState('')

  useEffect(() => {
    ;(async () => {
      const snap = await getDoc(doc(db, "monthlyStats", monthKey))
      const totals = snap.exists() ? ((snap.data() as any).totals || {}) : {}
      setMonthTotals(totals)
    })()
  }, [monthKey])

  useEffect(() => {
    ;(async () => {
      setLoading(true)

      const qy = query(
        collection(db, 'orders'),
        where('deliveryDate', '==', deliveryDate),
        where('venueId', '==', selectedVenue)
      )

      const snap = await getDocs(qy)

      const list = snap.docs.map(d => ({
        id: d.id,
        ...(d.data() as any)
      })) as Order[]

      setOrders(list)
      setLoading(false)
    })()
  }, [deliveryDate, selectedVenue])

  function exportMonthlyToRichard() {
    const subject = buildEmailSubject(monthKey)
    const body = buildEmailBody(monthKey, monthTotals)
    const csv = buildCSV(monthKey, monthTotals)

    downloadFile(`DessertTransfers_${monthKey}.csv`, csv, "text/csv")

    const mailto = `mailto:${HEAD_CHEF_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    window.location.href = mailto
  }

  async function handleClear(orderId: string) {
    const ok = window.confirm('Clear this order? This cannot be undone.')
    if (!ok) return

    await deleteDoc(doc(db, 'orders', orderId))
    setOrders(prev => prev.filter(o => o.id !== orderId))

    setMsg('Order cleared')
    setTimeout(() => setMsg(''), 1500)
  }

  const activeOrder = orders[0] || null
  const grandTotal = VENUES.reduce((s, v) => s + Number(monthTotals[v.id] || 0), 0)

  return (
    <Shell title="Bakery Dashboard">

      <div className="space-y-6">

        <div className={`${UI.panel} ${UI.panelPad}`}>
          <div className="text-white font-semibold mb-3">
            Monthly totals {monthKey}
          </div>

          <div className="space-y-2">
            {VENUES.map(v => (
              <div key={v.id} className="flex justify-between text-sm border-b border-white/10 pb-2">
                <div className="text-white/85">{v.name}</div>
                <div className="text-white font-semibold">
                  {Number(monthTotals[v.id] || 0)}
                </div>
              </div>
            ))}

            <div className="flex justify-between pt-3 text-sm">
              <div className="text-white/65">Grand total</div>
              <div className="text-white font-semibold">{grandTotal}</div>
            </div>
          </div>

          <div className="mt-4">
            <button onClick={exportMonthlyToRichard} className={UI.btnGhost}>
              Export & Email Richard
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          {VENUES.map(v => (
            <button
              key={v.id}
              onClick={() => setSelectedVenue(v.id)}
              className={`px-4 py-2 rounded-xl border ${
                selectedVenue === v.id ? UI.btnVenueOn : UI.btnVenueOff
              }`}
            >
              {v.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className={`${UI.panel} ${UI.panelPad} text-white`}>
            Loading...
          </div>
        ) : !activeOrder ? (
          <div className={`${UI.panel} ${UI.panelPad} ${UI.textMuted}`}>
            No order found for this venue.
          </div>
        ) : (
          <div className={`${UI.panel} ${UI.panelPad}`}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <div className="text-xl text-white font-semibold">
                  {activeOrder.venueName}
                </div>
                <div className="text-sm text-white/65">
                  Delivery {activeOrder.deliveryDate}
                </div>
              </div>

              <button
                onClick={() => handleClear(activeOrder.id)}
                className={UI.btnDanger}
              >
                Clear order
              </button>
            </div>

            <div className="space-y-2">
              {activeOrder.items.map(it => (
                <div key={it.productId} className="flex justify-between text-sm border-b border-white/10 pb-2">
                  <div className="text-white/85">{it.name}</div>
                  <div className="text-white font-semibold">{it.qty}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t border-white/10 pt-3 text-sm">
              <div className="flex justify-between">
                <div className="text-white/65">Total desserts</div>
                <div className="text-white font-semibold">{activeOrder.dessertCount}</div>
              </div>
            </div>
          </div>
        )}

        {msg && (
          <div className="text-xs px-3 py-2 rounded-xl border border-[#C7A24B]/40 bg-[#071427] text-[#E7C872] w-fit">
            {msg}
          </div>
        )}

      </div>
    </Shell>
  )
}