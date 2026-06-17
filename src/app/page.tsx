"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import CocinaView from "@/components/CocinaView"
import AdminView from "@/components/AdminView"

const tabVariants = {
  idle: { color: "#71717a", borderColor: "transparent" },
  active: { color: "#fafafa", borderColor: "#3f3f46" },
}

const pageVariants = {
  initial: { opacity: 0, y: 12, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -8, scale: 0.98 },
}

export default function Home() {
  const [view, setView] = useState<"cocina" | "admin">("cocina")
  const [time, setTime] = useState("")

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit", second: "2-digit" }))
    tick()
    const i = setInterval(tick, 1000)
    return () => clearInterval(i)
  }, [])

  const tabs = [
    { id: "cocina" as const, label: "Cocina", icon: "🍔" },
    { id: "admin" as const, label: "Admin", icon: "📊" },
  ]

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      <div className="absolute inset-0 bg-grid pointer-events-none" />
      <div
        className="absolute top-1/4 -left-24 w-[600px] h-[600px] animate-orb pointer-events-none opacity-60"
        style={{ background: "radial-gradient(circle, rgba(255,107,53,0.07) 0%, transparent 70%)" }}
      />
      <div
        className="absolute bottom-1/4 -right-24 w-[500px] h-[500px] animate-orb pointer-events-none opacity-40"
        style={{ background: "radial-gradient(circle, rgba(167,139,250,0.05) 0%, transparent 70%)", animationDelay: "-7s" }}
      />
      <div className="relative max-w-7xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex items-center justify-between mb-10"
        >
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <motion.h1
              className="text-2xl font-semibold tracking-tight animate-text-shimmer"
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              Perros <span className="text-zinc-500">&amp;</span> Burgers
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.4 }}
              className="text-sm text-zinc-600 mt-1"
            >
              Dashboard de cocina
            </motion.p>
          </motion.div>

          <div className="flex items-center gap-4">
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-sm text-zinc-600 font-mono tabular-nums"
            >
              {time}
            </motion.span>
            <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="flex gap-1 bg-zinc-900 rounded-lg p-1 border border-zinc-800"
          >
            {tabs.map((t) => (
              <motion.button
                key={t.id}
                onClick={() => setView(t.id)}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                animate={view === t.id ? "active" : "idle"}
                variants={tabVariants}
                transition={{ duration: 0.15 }}
                className={`px-4 py-2 text-sm font-medium rounded-md border ${
                  view === t.id ? "bg-zinc-800" : "bg-transparent hover:bg-zinc-800/30"
                }`}
              >
                {t.icon} {t.label}
              </motion.button>
            ))}
          </motion.div>
        </div>
        </motion.div>

        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.2, ease: "easeInOut" }}
          >
            {view === "cocina" ? <CocinaView /> : <AdminView />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
