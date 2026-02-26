import React, { useMemo, useState } from 'react'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { saveSession } from '../lib/storage'
import { go } from '../lib/router'

type VenueDoc = {
  id: string
  name: string
  pin: string
  isActive: boolean
  role?: 'bakery' | 'venue'
}

const HERO_IMAGE = 'https://i.postimg.cc/tC7nd3LH/Chat_GPT_Image_Jan_14_2026_03_05_19_PM.png'

function Key(props: { n: string; onClick: () => void }) {
  return (
    <button
      onClick={props.onClick}
      className="h-14 rounded-xl border border-white/15 bg-white/5 text-white text-lg font-semibold hover:bg-white/10 transition active:scale-[0.99]"
      type="button"
    >
      {props.n}
    </button>
  )
}

export function PinPage() {
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const masked = useMemo(() => {
    const dots = pin.split('').map(() => '•').join('')
    return dots.padEnd(4, '•')
  }, [pin])

  async function submit(p: string) {
    setBusy(true)
    setErr('')
    try {
      const qy = query(collection(db, 'venues'), where('pin', '==', p), where('isActive', '==', true))
      const snap = await getDocs(qy)
      if (snap.empty) {
        setErr('Wrong PIN')
        setPin('')
        return
      }
      const docu = snap.docs[0]
      const v = docu.data() as VenueDoc
      const role = v.role === 'bakery' ? 'bakery' : 'venue'
      saveSession({ venueId: docu.id, venueName: v.name, role })
      go(role === 'bakery' ? '/bakery' : '/order')
    } catch {
      setErr('Login failed')
      setPin('')
    } finally {
      setBusy(false)
    }
  }

  function push(n: string) {
    if (busy) return
    if (pin.length >= 4) return
    const next = (pin + n).slice(0, 4)
    setPin(next)
    if (next.length === 4) submit(next)
  }

  function back() {
    if (busy) return
    setPin(pin.slice(0, -1))
  }

  function clear() {
    if (busy) return
    setPin('')
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${HERO_IMAGE})` }}
      />
      <div className="absolute inset-0 bg-[#071427]/75" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/30 to-black/50" />

      <div className="relative z-10 w-full max-w-sm p-4">
        <div className="bg-[#0B213D]/90 border border-white/10 rounded-2xl shadow-xl p-6">
          <div className="text-white text-xl font-semibold">Venue PIN</div>
          <div className="mt-2 text-sm text-white/65">Enter 4 digits</div>

          <div className="mt-6 text-center text-3xl tracking-[0.3em] font-semibold text-white">
            {masked}
          </div>

          {err ? <div className="mt-4 text-sm text-red-200">{err}</div> : null}

          <div className="mt-6 grid grid-cols-3 gap-3">
            {['1','2','3','4','5','6','7','8','9'].map((n) => (
              <Key key={n} n={n} onClick={() => push(n)} />
            ))}

            <button
              onClick={clear}
              className="h-14 rounded-xl border border-white/15 bg-white/5 text-white text-sm hover:bg-white/10 transition"
              type="button"
            >
              Clear
            </button>

            <Key n="0" onClick={() => push('0')} />

            <button
              onClick={back}
              className="h-14 rounded-xl border border-white/15 bg-white/5 text-white text-sm hover:bg-white/10 transition"
              type="button"
            >
              Back
            </button>
          </div>

          <div className="mt-5 text-xs text-white/55">
            Bakery admin PIN also works.
          </div>
        </div>
      </div>
    </div>
  )
}