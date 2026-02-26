import React, { useEffect, useMemo, useState } from 'react'
import { collection, getDocs, orderBy, query, where } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { loadSession } from '../lib/storage'
import { Shell } from '../ui/shell'
import type { Order } from '../lib/types'

export function OrdersPage() {
  const session = loadSession()
  const venueId = session?.venueId || ''

  const [orders, setOrders] = useState<Order[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!venueId) return
    ;(async () => {
      setBusy(true)
      try {
        const qy = query(collection(db, 'orders'), where('venueId', '==', venueId), orderBy('createdAt', 'desc'))
        const snap = await getDocs(qy)
        setOrders(snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Order)))
      } finally {
        setBusy(false)
      }
    })()
  }, [venueId])

  const rows = useMemo(() => orders.slice(0, 50), [orders])

  return (
    <Shell title="Order history">
      <div className="bg-white rounded-2xl shadow p-4">
        {busy ? <div className="text-sm text-gray-600">Loading</div> : null}
        <div className="mt-2 divide-y">
          {rows.map((o) => (
            <div key={o.id} className="py-3 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold">{o.deliveryDate}</div>
                <div className="text-sm text-gray-500">{o.items?.length || 0} lines. {o.dessertCount} desserts. £{Number(o.dessertCost||0).toFixed(2)}</div>
              </div>
              <div className="text-sm">
                <span className="px-2 py-1 rounded-lg border">{o.status}</span>
              </div>
            </div>
          ))}
          {rows.length === 0 && !busy ? (
            <div className="py-10 text-center text-sm text-gray-500">No orders yet</div>
          ) : null}
        </div>
      </div>
    </Shell>
  )
}
