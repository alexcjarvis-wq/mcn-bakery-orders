import React from "react"
import { loadSession } from "../lib/storage"

export function Shell(props: { title: string; children: React.ReactNode }) {
  const session = loadSession()

  const badge =
    session?.role === "bakery"
      ? "Bakery"
      : session?.venueName || "Venue"

  return (
    <div className="min-h-screen bg-[#071427]">
      
      <div className="sticky top-0 z-40 border-b border-white/10 bg-[#071427]/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          
          <div>
            <div className="text-white text-xl font-semibold tracking-tight">
              MCN Bakery Orders
            </div>
            <div className="text-white/60 text-sm mt-1">
              {props.title}
            </div>
          </div>

          <div className="flex items-center gap-3">

            <div className="px-3 py-1 rounded-full border border-[#C7A24B]/40 bg-[#0B213D] text-[#E7C872] text-sm">
              {badge}
            </div>

            <button
              className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10 transition"
              data-go={session?.role === "bakery" ? "/bakery" : "/orders"}
            >
              Dashboard
            </button>

            <button
              className="px-4 py-2 rounded-xl bg-[#C7A24B] text-[#071427] hover:bg-[#E7C872] transition"
              data-act="logout"
            >
              Log out
            </button>

          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {props.children}
      </div>

    </div>
  )
}