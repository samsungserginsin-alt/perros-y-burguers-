"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import PedidoCard from "./PedidoCard"
import type { Pedido } from "@/lib/types"

interface Resumen {
  total_pedidos: number
  ventas: number
  en_cocina: number
  entregados: number
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, stiffness: 200, damping: 18 },
  },
}

const metricColorSets = [
  { bg: "linear-gradient(135deg, rgba(255,107,53,0.12), transparent 70%)", border: "#ff6b35", borderDim: "rgba(255,107,53,0.2)", shadow: "rgba(255,107,53,0.15)", circleBg: "rgba(255,107,53,0.15)" },
  { bg: "linear-gradient(135deg, rgba(251,191,36,0.12), transparent 70%)", border: "#fbbf24", borderDim: "rgba(251,191,36,0.2)", shadow: "rgba(251,191,36,0.15)", circleBg: "rgba(251,191,36,0.15)" },
  { bg: "linear-gradient(135deg, rgba(52,211,153,0.12), transparent 70%)", border: "#34d399", borderDim: "rgba(52,211,153,0.2)", shadow: "rgba(52,211,153,0.15)", circleBg: "rgba(52,211,153,0.15)" },
  { bg: "linear-gradient(135deg, rgba(167,139,250,0.12), transparent 70%)", border: "#a78bfa", borderDim: "rgba(167,139,250,0.2)", shadow: "rgba(167,139,250,0.15)", circleBg: "rgba(167,139,250,0.15)" },
  { bg: "linear-gradient(135deg, rgba(34,211,238,0.12), transparent 70%)", border: "#22d3ee", borderDim: "rgba(34,211,238,0.2)", shadow: "rgba(34,211,238,0.15)", circleBg: "rgba(34,211,238,0.15)" },
]

function AnimatedNumber({ value }: { value: string | number }) {
  return (
    <motion.span
      key={String(value)}
      initial={{ opacity: 0, y: -8, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.9 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="tabular-nums"
    >
      {value}
    </motion.span>
  )
}

function confetti() {
  const canvas = document.createElement("canvas")
  canvas.className = "fixed inset-0 pointer-events-none z-50"
  canvas.style.width = "100vw"
  canvas.style.height = "100vh"
  document.body.appendChild(canvas)
  const ctx = canvas.getContext("2d")!
  const W = window.innerWidth, H = window.innerHeight
  canvas.width = W; canvas.height = H
  const colors = ["#ff6b35", "#fbbf24", "#34d399", "#a78bfa", "#22d3ee", "#ef4444"]
  const pieces = Array.from({ length: 120 }, () => ({
    x: Math.random() * W, y: Math.random() * -H, w: 6 + Math.random() * 4, h: 4 + Math.random() * 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    vx: (Math.random() - 0.5) * 6, vy: 2 + Math.random() * 4, r: Math.random() * 360,
    dr: (Math.random() - 0.5) * 10, o: 1,
  }))
  let frames = 0
  const id = setInterval(() => {
    ctx.clearRect(0, 0, W, H)
    let alive = false
    for (const p of pieces) {
      if (p.y > H + 50 || p.o <= 0) continue
      alive = true
      p.x += p.vx; p.vy += 0.08; p.y += p.vy; p.r += p.dr
      if (frames > 80) p.o -= 0.015
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((p.r * Math.PI) / 180)
      ctx.globalAlpha = Math.max(0, p.o)
      ctx.fillStyle = p.color
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
      ctx.restore()
    }
    frames++
    if (!alive) { clearInterval(id); canvas.remove() }
  }, 16)
}

export default function CocinaView() {
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [resumen, setResumen] = useState<Resumen | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [countdown, setCountdown] = useState("--")
  const [toast, setToast] = useState("")
  const [selectedPedido, setSelectedPedido] = useState<Pedido | null>(null)
  const [muted, setMuted] = useState(false)
  const [connected, setConnected] = useState(true)
  const prevPending = useRef(0)

  const playBeep = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain); gain.connect(ctx.destination)
      osc.frequency.value = 880; gain.gain.value = 0.08
      osc.start(); osc.stop(ctx.currentTime + 0.12)
    } catch {}
  }

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission()
  }, [])

  const fetchData = useCallback(async () => {
    try {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), loading ? 35000 : 12000)
      const res = await fetch("/api/pedidos", { signal: ctrl.signal })
      clearTimeout(timer)
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setPedidos(data.pedidos)
      setResumen(data.resumen)
      setError("")
      setConnected(true)

      const pending = data.pedidos?.filter((p: Pedido) => p.estado === "pendiente").length ?? 0
      if (pending > prevPending.current) {
        if (!muted) playBeep()
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("🍔 Nuevo pedido", { body: `${pending} pendiente(s) — revisa cocina` })
        }
      }
      prevPending.current = pending

      if (data.first) {
        const ms = Date.now() - new Date(data.first.fecha_hora).getTime()
        const mins = Math.floor(ms / 60000)
        setCountdown(mins < 60 ? `${mins}m ${Math.floor((ms % 60000) / 1000)}s` : `${Math.floor(mins / 60)}h ${mins % 60}m`)
      }
    } catch (e: any) {
      if (e?.name !== "AbortError") { setError(e?.message || "Error de conexión"); setConnected(false) }
    } finally {
      setLoading(false)
    }
  }, [loading])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 10000)
    return () => clearInterval(interval)
  }, [fetchData])

  const handleListo = async (pedidoId: string) => {
    const nombre = pedidos.find(p => p.pedido_id === pedidoId)?.nombre_cliente ?? "Pedido"
    setToast(`✅ ${nombre} marcado como listo`)
    setTimeout(() => setToast(""), 3000)
    confetti()
    try {
      await fetch("/api/pedidos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pedido_id: pedidoId, estado: "entregado" }),
      })
      fetchData()
    } catch (e) {
      console.error(e)
    }
  }

  const pendientes = pedidos.filter((p) => p.estado === "pendiente")
  const aprobados = pedidos.filter((p) => p.estado === "aprobado")

  const isLate = (p: Pedido) => Date.now() - new Date(p.fecha_hora).getTime() > 25 * 60000
  const sortedPendientes = [...pendientes].sort((a, b) => {
    const aLate = isLate(a); const bLate = isLate(b)
    if (aLate && !bLate) return -1; if (!aLate && bLate) return 1
    return 0
  })

  const topProducts = pedidos.reduce((acc, p) => {
    p.pedido.split(",").forEach((item) => {
      const name = item.trim().split(" x")[0].trim()
      if (name) acc[name] = (acc[name] || 0) + 1
    })
    return acc
  }, {} as Record<string, number>)
  const topList = Object.entries(topProducts).sort((a, b) => b[1] - a[1]).slice(0, 5)

  const metrics = [
    { icon: "📋", label: "Pedidos Hoy", value: resumen?.total_pedidos ?? 0 },
    { icon: "🟡", label: "En Cocina", value: resumen?.en_cocina ?? 0 },
    { icon: "✅", label: "Entregados", value: resumen?.entregados ?? 0 },
    { icon: "💰", label: "Ventas Hoy", value: `$${(resumen?.ventas ?? 0).toLocaleString()}` },
    { icon: "⏱️", label: "Más Antiguo", value: countdown },
  ]

  return (
    <div className="relative">
      <motion.div
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1, y: [0, -8, 0] }}
        transition={{ delay: 0.5, duration: 0.6, type: "spring", stiffness: 100, y: { repeat: Infinity, duration: 3, ease: "easeInOut", delay: 0.5 } }}
        className="absolute text-2xl top-[2%] left-[2%] pointer-events-none"
      >
        🍔
      </motion.div>
      <motion.div
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1, y: [0, 8, 0] }}
        transition={{ delay: 0.8, duration: 0.6, type: "spring", stiffness: 100, y: { repeat: Infinity, duration: 4, ease: "easeInOut", delay: 0.8 } }}
        className="absolute text-2xl bottom-[5%] right-[1%] pointer-events-none"
      >
        🌭
      </motion.div>
      <motion.div
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1, y: [0, -6, 0] }}
        transition={{ delay: 1.1, duration: 0.6, type: "spring", stiffness: 100, y: { repeat: Infinity, duration: 3.5, ease: "easeInOut", delay: 1.1 } }}
        className="absolute text-xl top-[8%] right-[3%] pointer-events-none"
      >
        🥤
      </motion.div>
      <motion.div
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1, y: [0, 6, 0] }}
        transition={{ delay: 0.6, duration: 0.6, type: "spring", stiffness: 100, y: { repeat: Infinity, duration: 2.8, ease: "easeInOut", delay: 0.6 } }}
        className="absolute text-xl bottom-[8%] left-[3%] pointer-events-none"
      >
        🍟
      </motion.div>
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={containerVariants} className="grid grid-cols-5 gap-3 mb-6">
        {metrics.map((m, i) => {
          const c = metricColorSets[i] ?? metricColorSets[0]

          const total = resumen?.total_pedidos ?? 1
          const entregados = resumen?.entregados ?? 0
          const pendientesCount = pendientes.length
          const aprobadosCount = aprobados.length
          const ratio = entregados / total

          let extra: React.ReactNode = null
          if (m.label === "En Cocina" && (pendientesCount + aprobadosCount) > 0) {
            const sum = pendientesCount + aprobadosCount
            extra = (
              <div className="flex h-1 rounded-full overflow-hidden bg-zinc-800 mt-1.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(pendientesCount / sum) * 100}%` }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className="h-full rounded-full"
                  style={{ background: "#fbbf24" }}
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(aprobadosCount / sum) * 100}%` }}
                  transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }}
                  className="h-full rounded-full"
                  style={{ background: "#34d399" }}
                />
              </div>
            )
          } else if (m.label === "Entregados" && total > 0) {
            const r = 14, cx = 20, cy = 20, circ = 2 * Math.PI * r
            extra = (
              <svg width={40} height={40} viewBox="0 0 40 40" className="shrink-0">
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="#27272a" strokeWidth={3} />
                <motion.circle
                  cx={cx} cy={cy} r={r}
                  fill="none" stroke={c.border}
                  strokeWidth={3} strokeLinecap="round"
                  strokeDasharray={circ}
                  initial={{ strokeDashoffset: circ }}
                  animate={{ strokeDashoffset: circ * (1 - ratio) }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  transform={`rotate(-90 ${cx} ${cy})`}
                />
                <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central"
                  fill="#fafafa" fontSize={8} fontFamily="monospace" fontWeight={600}>
                  {Math.round(ratio * 100)}
                </text>
              </svg>
            )
          } else if (m.label === "Pedidos Hoy" && total > 0) {
            extra = (
              <div className="flex items-center gap-1 mt-1">
                <div className="flex-1 h-1 rounded-full bg-zinc-800 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min((entregados / total) * 100, 100)}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="h-full rounded-full"
                    style={{ background: c.border }}
                  />
                </div>
                <span className="text-[9px] text-zinc-600 tabular-nums">{entregados}/{total}</span>
              </div>
            )
          } else if (m.label === "Ventas Hoy") {
            const promedio = total > 1 ? (resumen?.ventas ?? 0) / total : 0
            extra = (
              <div className="flex items-center gap-1 mt-1">
                <span className="text-[9px] text-zinc-600">~${Math.round(promedio).toLocaleString()}/ped</span>
              </div>
            )
          }

          return (
            <motion.div
              key={m.label}
              variants={itemVariants}
              whileHover={{ y: -4, borderColor: c.border, boxShadow: `0 0 24px ${c.shadow}` }}
              style={{ background: c.bg, borderColor: c.borderDim }}
              className="rounded-lg p-3 transition-all duration-200 relative overflow-hidden group"
            >
              <motion.div
                animate={{ x: ["-100%", "200%"] }}
                transition={{ repeat: Infinity, duration: 4, ease: "linear", delay: i * 0.6 }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.03] to-transparent pointer-events-none"
              />
              <div className="flex items-center gap-2 mb-1.5">
                <motion.div
                  animate={{ scale: [1, 1.08, 1], rotate: [0, 2, -2, 0] }}
                  transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                  style={{ background: c.circleBg, color: c.border }}
                  className="w-6 h-6 rounded-lg flex items-center justify-center text-xs"
                >
                  {m.icon}
                </motion.div>
                <span className="text-[10px] font-medium tracking-wide text-zinc-500 uppercase">{m.label}</span>
              </div>
              <div className="text-white text-lg font-semibold tabular-nums">
                <AnimatedNumber value={m.value} />
              </div>
              {extra}
            </motion.div>
          )
        })}
      </motion.div>

      {topList.length > 0 && (
        <motion.div variants={itemVariants} className="flex items-center gap-3 mb-4 flex-wrap">
          <span className="text-[10px] text-zinc-600 uppercase tracking-wider font-medium">🔥 Top hoy:</span>
          {topList.map(([name, count], i) => (
            <motion.span
              key={name}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className="text-[11px] text-zinc-400 bg-zinc-900/70 border border-zinc-800 px-2 py-0.5 rounded-md"
            >
              {name} <span className="text-zinc-600">×{count}</span>
            </motion.span>
          ))}
        </motion.div>
      )}

      <motion.div
        variants={itemVariants}
        className="flex items-center justify-between mb-4"
      >
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-widest">
            Pedidos en Cocina
          </h2>
          <motion.span
            key={`pendientes-${pendientes.length}`}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-xs text-zinc-600 bg-zinc-900 px-2 py-0.5 rounded-md border border-zinc-800"
          >
            {pendientes.length} pendientes
          </motion.span>
          <motion.span
            key={`aprobados-${aprobados.length}`}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-xs text-zinc-600 bg-zinc-900 px-2 py-0.5 rounded-md border border-zinc-800"
          >
            {aprobados.length} aprobados
          </motion.span>
        </div>
        <div className="flex items-center gap-2">
          <motion.div
            animate={{ opacity: connected ? 1 : 0.5 }}
            className="flex items-center gap-1.5"
          >
            <motion.div
              animate={{ scale: connected ? [1, 1.1, 1] : 1 }}
              transition={{ repeat: connected ? Infinity : 0, duration: 2 }}
              className={`w-2 h-2 rounded-full ${connected ? "bg-emerald-500" : "bg-red-500"}`}
            />
            <span className={`text-[10px] ${connected ? "text-emerald-600" : "text-red-600"}`}>
              {connected ? "online" : "offline"}
            </span>
          </motion.div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setMuted(!muted)}
            className={`text-xs px-2 py-1 rounded transition-colors ${muted ? "bg-zinc-800 text-zinc-500" : "bg-zinc-800/50 text-zinc-400"}`}
          >
            {muted ? "🔇" : "🔊"}
          </motion.button>
          <motion.button
            whileHover={{ rotate: 180, scale: 1.05 }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: "spring", stiffness: 200 }}
            onClick={fetchData}
            className="text-zinc-600 hover:text-zinc-400 transition-colors text-xs"
          >
            ↻
          </motion.button>
        </div>
      </motion.div>

      {loading ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-32 gap-4"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
            className="w-8 h-8 border-2 border-zinc-700 border-t-white rounded-full"
          />
          <motion.div
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="text-zinc-600 text-sm"
          >
            Cargando pedidos...
          </motion.div>
        </motion.div>
      ) : error ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
          className="bg-zinc-900 border border-red-900/50 rounded-lg p-8 text-center"
        >
          <motion.div
            animate={{ x: [0, -4, 4, -4, 4, 0] }}
            transition={{ duration: 0.4 }}
            className="text-red-400 text-sm mb-3"
          >
            {error}
          </motion.div>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={fetchData}
            className="text-xs text-zinc-500 hover:text-white transition-colors bg-zinc-800 px-4 py-2 rounded-md"
          >
            Reintentar
          </motion.button>
        </motion.div>
      ) : pedidos.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 150 }}
          className="bg-zinc-900 border border-zinc-800 rounded-lg p-16 text-center"
        >
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            className="text-zinc-700 text-4xl mb-4"
          >
            🎉
          </motion.div>
          <div className="text-zinc-500 text-sm">No hay pedidos pendientes</div>
        </motion.div>
      ) : (
        <motion.div variants={containerVariants} className="space-y-2">
          {sortedPendientes.map((p, i) => (
            <motion.div key={p.pedido_id} variants={itemVariants} custom={i}>
              <PedidoCard pedido={p} onListo={handleListo} onDetail={() => setSelectedPedido(p)} />
            </motion.div>
          ))}
          {aprobados.map((p, i) => (
            <motion.div key={p.pedido_id} variants={itemVariants} custom={i + pendientes.length}>
              <PedidoCard pedido={p} onListo={handleListo} onDetail={() => setSelectedPedido(p)} />
            </motion.div>
          ))}
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-center text-xs text-zinc-700 pt-8 border-t border-zinc-900 mt-8"
      >
        <motion.span
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          ●
        </motion.span>{" "}
        Auto-refresh cada 10s
      </motion.div>
    </motion.div>

    <AnimatePresence>
      {selectedPedido && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSelectedPedido(null)}
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-40 p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", stiffness: 250, damping: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-zinc-900 border border-zinc-800 rounded-xl max-w-lg w-full p-6 relative"
          >
            <motion.button
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setSelectedPedido(null)}
              className="absolute top-3 right-3 text-zinc-600 hover:text-white text-lg"
            >
              ✕
            </motion.button>

            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-white">{selectedPedido.nombre_cliente}</h3>
                <span className="text-xs text-zinc-600 font-mono">#{selectedPedido.pedido_id}</span>
              </div>
              <span className="text-2xl font-bold text-white tabular-nums">
                ${selectedPedido.total.toLocaleString()}
              </span>
            </div>

            <div className="space-y-3 mb-5">
              <div>
                <span className="text-[10px] text-zinc-600 uppercase tracking-wider font-medium">Pedido</span>
                <div className="text-sm text-zinc-300 mt-0.5 whitespace-pre-wrap">
                  {selectedPedido.pedido.split(",").map((item, i) => (
                    <div key={i} className="flex items-center gap-2 py-0.5">
                      <span className="w-1 h-1 rounded-full bg-zinc-600 shrink-0" />
                      {item.trim()}
                    </div>
                  ))}
                </div>
              </div>

              {selectedPedido.personalizaciones && !["ninguna", "", "Ninguna"].includes(selectedPedido.personalizaciones) && (
                <div>
                  <span className="text-[10px] text-zinc-600 uppercase tracking-wider font-medium">Personalizaciones</span>
                  <p className="text-sm text-amber-400 mt-0.5 italic">{selectedPedido.personalizaciones}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-zinc-600 block">📍 Dirección</span>
                  <span className="text-zinc-300">{selectedPedido.direccion}{selectedPedido.ciudad ? `, ${selectedPedido.ciudad}` : ""}</span>
                </div>
                <div>
                  <span className="text-zinc-600 block">📱 Teléfono</span>
                  <span className="text-zinc-300">{selectedPedido.telefono}</span>
                </div>
                <div>
                  <span className="text-zinc-600 block">💳 Pago</span>
                  <span className="text-zinc-300">{selectedPedido.metodo_pago === "transferencia_nequi" ? "Nequi" : "Efectivo"}</span>
                </div>
                <div>
                  <span className="text-zinc-600 block">📌 Estado</span>
                  <span className={selectedPedido.estado === "aprobado" ? "text-emerald-400" : "text-amber-400"}>
                    {selectedPedido.estado}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => { setSelectedPedido(null); handleListo(selectedPedido.pedido_id) }}
                className="flex-1 bg-white text-black text-sm font-medium py-2.5 rounded-lg"
              >
                ✅ Listo
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedPedido(null)}
                className="flex-1 bg-zinc-800 text-zinc-400 text-sm font-medium py-2.5 rounded-lg"
              >
                Cerrar
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 40, x: "-50%" }}
          animate={{ opacity: 1, y: 0, x: "-50%" }}
          exit={{ opacity: 0, y: 20, x: "-50%" }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className="fixed bottom-6 left-1/2 bg-zinc-900 border border-zinc-700 text-white px-5 py-3 rounded-lg shadow-xl text-sm font-medium z-50"
        >
          {toast}
        </motion.div>
      )}
    </AnimatePresence>
  </div>
  )
}
