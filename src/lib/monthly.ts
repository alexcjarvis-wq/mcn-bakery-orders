import { doc, runTransaction, serverTimestamp } from "firebase/firestore"
import { db } from "./firebase"

function monthKeyFromISODate(isoDate: string) {
  return isoDate.slice(0, 7) // YYYY-MM
}

export async function incrementMonthlyDesserts(venueId: string, deliveryDateISO: string, count: number) {
  const key = monthKeyFromISODate(deliveryDateISO)
  const ref = doc(db, "monthlyStats", key)

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    const data = snap.exists() ? (snap.data() as any) : { totals: {} }
    const totals = data.totals || {}
    const current = Number(totals[venueId] || 0)
    totals[venueId] = current + Number(count || 0)

    tx.set(ref, { totals, updatedAt: Date.now() }, { merge: true })
  })
}