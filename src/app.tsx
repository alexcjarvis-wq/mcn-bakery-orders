import React, { useEffect, useMemo, useState } from 'react'
import { wireGlobalClick } from './lib/click'
import { loadSession } from './lib/storage'
import { PinPage } from './pages/pin'
import { OrderPage } from './pages/order'
import { OrdersPage } from './pages/orders'
import { BakeryPage } from './pages/bakery'
import { go } from './lib/router'

function usePath() {
  const [p, setP] = useState(window.location.pathname)
  useEffect(() => {
    const onPop = () => setP(window.location.pathname)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  return p
}

export function App() {
  const path = usePath()
  const session = useMemo(() => loadSession(), [path])

  useEffect(() => {
    wireGlobalClick()
  }, [])

  useEffect(() => {
    if (!session && path !== '/pin') go('/pin')
    if (session && path === '/') go(session.role === 'bakery' ? '/bakery' : '/order')
  }, [session, path])

  if (path === '/pin') return <PinPage />
  if (path === '/order') return <OrderPage />
  if (path === '/orders') return <OrdersPage />
  if (path === '/bakery') return <BakeryPage />
  if (path === '/logout') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <button className="px-4 py-3 rounded-lg bg-black text-white" data-act="logout">Log out</button>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="max-w-md w-full p-6">
        <div className="text-xl font-semibold">Not found</div>
        <div className="mt-3">
          <button className="px-4 py-3 rounded-lg bg-black text-white" data-go="/pin">Go to login</button>
        </div>
      </div>
    </div>
  )
}
