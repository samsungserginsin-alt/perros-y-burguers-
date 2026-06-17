"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { motion } from "framer-motion"
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, CartesianGrid, ReferenceLine,
} from "recharts"

const COLORS = ["#ff6b35", "#a78bfa", "#f472b6", "#34d399", "#fbbf24", "#22d3ee"]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.05 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, stiffness: 200, damping: 18 },
  },
}

const chartVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, type: "spring" as const, stiffness: 150, damping: 15 },
  }),
}

const kpiColorSets = [
  { bg: "linear-gradient(135deg, rgba(255,107,53,0.12), transparent 70%)", border: "#ff6b35", borderDim: "rgba(255,107,53,0.2)", shadow: "rgba(255,107,53,0.15)", circleBg: "rgba(255,107,53,0.15)" },
  { bg: "linear-gradient(135deg, rgba(52,211,153,0.12), transparent 70%)", border: "#34d399", borderDim: "rgba(52,211,153,0.2)", shadow: "rgba(52,211,153,0.15)", circleBg: "rgba(52,211,153,0.15)" },
  { bg: "linear-gradient(135deg, rgba(251,191,36,0.12), transparent 70%)", border: "#fbbf24", borderDim: "rgba(251,191,36,0.2)", shadow: "rgba(251,191,36,0.15)", circleBg: "rgba(251,191,36,0.15)" },
  { bg: "linear-gradient(135deg, rgba(167,139,250,0.12), transparent 70%)", border: "#a78bfa", borderDim: "rgba(167,139,250,0.2)", shadow: "rgba(167,139,250,0.15)", circleBg: "rgba(167,139,250,0.15)" },
  { bg: "linear-gradient(135deg, rgba(244,114,182,0.12), transparent 70%)", border: "#f472b6", borderDim: "rgba(244,114,182,0.2)", shadow: "rgba(244,114,182,0.15)", circleBg: "rgba(244,114,182,0.15)" },
]

function AnimatedNumber({ value }: { value: string | number }) {
  return (
    <motion.span
      key={String(value)}
      initial={{ opacity: 0, y: -8, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="tabular-nums"
    >
      {value}
    </motion.span>
  )
}

export default function AdminView() {
  const [authenticated, setAuthenticated] = useState(false)
  const [user, setUser] = useState("")
  const [pass, setPass] = useState("")
  const [loginError, setLoginError] = useState("")
  const [from, setFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 7)
    return d.toISOString().split("T")[0]
  })
  const [to, setTo] = useState(() => new Date().toISOString().split("T")[0])
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [dailyTarget, setDailyTarget] = useState(200)
  const [editingTarget, setEditingTarget] = useState(false)

  const presets = [
    { label: "Hoy", value: "today" },
    { label: "Ayer", value: "yesterday" },
    { label: "7d", value: "7d" },
    { label: "Mes", value: "month" },
    { label: "30d", value: "30d" },
  ]
  const activePreset = presets.find(p => {
    const today = new Date().toISOString().split("T")[0]
    if (p.value === "today") return from === today && to === today
    if (p.value === "yesterday") {
      const y = new Date(); y.setDate(y.getDate() - 1)
      const ys = y.toISOString().split("T")[0]
      return from === ys && to === ys
    }
    if (p.value === "7d") {
      const d = new Date(); d.setDate(d.getDate() - 7)
      return from === d.toISOString().split("T")[0] && to === today
    }
    if (p.value === "month") {
      const d = new Date(); d.setDate(1)
      return from === d.toISOString().split("T")[0] && to === today
    }
    if (p.value === "30d") {
      const d = new Date(); d.setDate(d.getDate() - 30)
      return from === d.toISOString().split("T")[0] && to === today
    }
    return false
  })?.value ?? "custom"

  const setDatePreset = (preset: string) => {
    const today = new Date()
    const f = new Date()
    if (preset === "today") { today.setHours(0,0,0,0); f.setTime(today.getTime()) }
    else if (preset === "yesterday") { today.setDate(today.getDate() - 1); f.setTime(today.getTime()) }
    else if (preset === "7d") f.setDate(f.getDate() - 6)
    else if (preset === "month") f.setDate(1)
    else if (preset === "30d") f.setDate(f.getDate() - 29)
    setFrom(f.toISOString().split("T")[0])
    setTo(today.toISOString().split("T")[0])
  }

  const updateEstado = async (pedidoId: string, estado: string) => {
    try {
      await fetch("/api/pedidos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pedido_id: pedidoId, estado }),
      })
      fetchData()
    } catch (e) { console.error(e) }
  }

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/ventas?from=${from}&to=${to}`)
      const d = await res.json()
      if (!d.error) setData(d)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [from, to])

  useEffect(() => {
    if (authenticated) { fetchData(); const i = setInterval(fetchData, 30000); return () => clearInterval(i) }
  }, [authenticated, fetchData])

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    if (user === "admin" && pass === "perros2026") { setAuthenticated(true); setLoginError("") }
    else { setLoginError("Credenciales incorrectas") }
  }

  const filteredOrders = useMemo(() => {
    if (!data?.orders) return []
    if (!searchTerm) return data.orders
    const t = searchTerm.toLowerCase()
    return data.orders.filter((o: any) =>
      o.nombre_cliente?.toLowerCase().includes(t) ||
      o.pedido_id?.toLowerCase().includes(t) ||
      o.pedido?.toLowerCase().includes(t)
    )
  }, [data?.orders, searchTerm])

  if (!authenticated) {
    return (
      <div className="relative flex items-center justify-center py-32">
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1, y: [0, -8, 0] }}
          transition={{ delay: 0.5, duration: 0.6, type: "spring", stiffness: 100, y: { repeat: Infinity, duration: 3, ease: "easeInOut", delay: 0.5 } }}
          className="absolute text-3xl top-[15%] left-[18%] pointer-events-none"
        >
          🍔
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1, y: [0, 8, 0] }}
          transition={{ delay: 0.8, duration: 0.6, type: "spring", stiffness: 100, y: { repeat: Infinity, duration: 4, ease: "easeInOut", delay: 0.8 } }}
          className="absolute text-3xl bottom-[20%] right-[15%] pointer-events-none"
        >
          🌭
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1, y: [0, -6, 0] }}
          transition={{ delay: 1.1, duration: 0.6, type: "spring", stiffness: 100, y: { repeat: Infinity, duration: 3.5, ease: "easeInOut", delay: 1.1 } }}
          className="absolute text-2xl top-[30%] right-[20%] pointer-events-none"
        >
          🥤
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1, y: [0, 6, 0] }}
          transition={{ delay: 0.6, duration: 0.6, type: "spring", stiffness: 100, y: { repeat: Infinity, duration: 2.8, ease: "easeInOut", delay: 0.6 } }}
          className="absolute text-2xl bottom-[25%] left-[20%] pointer-events-none"
        >
          🍟
        </motion.div>

        <div className="relative w-full max-w-sm">
          <div className="absolute -inset-[1px] bg-gradient-to-br from-[#ff6b35] via-[#a78bfa] to-[#ff6b35] rounded-xl opacity-40 blur-[2px]" />
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
            className="relative bg-zinc-900/80 backdrop-blur-md border border-zinc-800 rounded-xl p-8"
          >
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mb-8 text-center"
            >
              <motion.div
                animate={{ scale: [1, 1.1, 1], opacity: [0.8, 1, 0.8] }}
                transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
                className="text-2xl mb-3"
              >
                🛡️
              </motion.div>
              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="text-xl font-semibold tracking-tight"
              >
                <span className="text-white">Perros </span>
                <span className="text-zinc-500">&amp;</span>
                <span className="text-white"> Burgers</span>
              </motion.h1>
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.3, duration: 0.4 }}
                className="h-px bg-gradient-to-r from-transparent via-zinc-600 to-transparent mx-8 my-3"
              />
              <p className="text-sm text-zinc-500">Panel de Administración</p>
            </motion.div>
            <motion.form
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              onSubmit={handleLogin}
              className="space-y-3"
            >
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 }}
              >
                <input type="text" placeholder="Usuario" value={user}
                  onChange={(e) => setUser(e.target.value)}
                  className="w-full bg-black/50 border border-zinc-800 rounded-md px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500/30 transition-all" />
              </motion.div>
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
              >
                <input type="password" placeholder="Contraseña" value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  className="w-full bg-black/50 border border-zinc-800 rounded-md px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500/30 transition-all" />
              </motion.div>
              {loginError && (
                <motion.p
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-red-400 text-xs text-center"
                >
                  {loginError}
                </motion.p>
              )}
              <motion.button
                whileHover={{ scale: 1.02, boxShadow: "0 0 20px rgba(255,255,255,0.1)" }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                className="w-full bg-gradient-to-r from-white to-zinc-300 text-black text-sm font-medium py-2 rounded-md hover:from-zinc-100 hover:to-zinc-200 transition-all"
              >
                Ingresar
              </motion.button>
            </motion.form>
          </motion.div>
        </div>
      </div>
    )
  }

  const kpi = data?.kpi
  const prev = data?.prevKpi
  const trend = (current: number, previous: number) => {
    if (!previous) return <span className="text-zinc-700">—</span>
    const pct = ((current - previous) / previous) * 100
    return <span className={`text-xs ${pct >= 0 ? "text-emerald-500" : "text-red-500"}`}>
      {pct >= 0 ? "▲" : "▼"} {Math.abs(pct).toFixed(0)}%
    </span>
  }

  const kpis = kpi ? [
    { icon: "📦", label: "Pedidos", value: kpi.total_pedidos, trend: trend(kpi.total_pedidos, prev?.total_pedidos) },
    { icon: "✅", label: "Entregados", value: kpi.entregados, trend: trend(kpi.entregados, prev?.entregados) },
    { icon: "⏳", label: "Activos", value: kpi.activos, trend: null },
    { icon: "💰", label: "Ventas", value: `$${kpi.ventas_totales.toLocaleString()}`, trend: trend(kpi.ventas_totales, prev?.ventas_totales) },
    { icon: "🎫", label: "Ticket Prom.", value: `$${Math.round(Number(kpi.ticket_promedio)).toLocaleString()}`, trend: trend(kpi.ticket_promedio, prev?.ticket_promedio) },
  ] : []

  const ventasMean = data?.ventas_dia?.length
    ? data.ventas_dia.reduce((s: number, r: any) => s + r.ventas, 0) / data.ventas_dia.length
    : 0

  const periodDays = Math.max(1, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000) + 1)
  const periodTarget = dailyTarget * periodDays
  const progressPct = kpi ? Math.min(100, (Number(kpi.ventas_totales) / periodTarget) * 100) : 0

  function exportCSV() {
    if (!data) return
    const bom = "\uFEFF"
    const sep = ","
    const q = (s: any) => `"${String(s ?? "").replace(/"/g, '""')}"`
    const n = (v: any) => Number(v ?? 0).toLocaleString()
    const nl = "\r\n"

    let csv = bom
    csv += `"Reporte Perros & Burgers - ${from} a ${to}"${nl}${nl}`

    csv += `RESUMEN${nl}`
    csv += `Total Pedidos${sep}${n(data.kpi?.total_pedidos)}${nl}`
    csv += `Entregados${sep}${n(data.kpi?.entregados)}${nl}`
    csv += `Activos${sep}${n(data.kpi?.activos)}${nl}`
    csv += `Ventas Totales${sep}$${n(data.kpi?.ventas_totales)}${nl}`
    csv += `Ticket Promedio${sep}$${n(data.kpi?.ticket_promedio)}${nl}${nl}`

    csv += `VENTAS POR DIA${nl}`
    csv += `Fecha${sep}Pedidos${sep}Ventas${sep}Ticket Prom${nl}`
    data.ventas_dia?.forEach((r: any) => {
      csv += `${r.dia}${sep}${r.pedidos}${sep}$${n(r.ventas)}${sep}$${n(r.ticket_prom)}${nl}`
    })
    csv += nl

    csv += `PRODUCTOS MAS VENDIDOS${nl}`
    csv += `Producto${sep}Cantidad${nl}`
    data.productos?.forEach((r: any) => {
      csv += `${q(r.producto)}${sep}${r.cantidad}${nl}`
    })
    csv += nl

    csv += `PEDIDOS${nl}`
    csv += `ID${sep}Cliente${sep}Pedido${sep}Total${sep}Pago${sep}Estado${sep}Fecha${nl}`
    data.orders?.forEach((o: any) => {
      csv += `${o.pedido_id}${sep}${q(o.nombre_cliente)}${sep}${q(o.pedido)}${sep}$${n(o.total)}${sep}${o.metodo_pago}${sep}${o.estado}${sep}${o.fecha_hora}${nl}`
    })

    const filename = `perros_burgers_${from}_${to}.csv`
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = filename; a.click()
    URL.revokeObjectURL(url)
  }

  const tooltipStyle = { background: "#111", border: "1px solid #222", borderRadius: 6, fontSize: 12, color: "#fafafa" }

  const highlightMatch = (text: string, query: string) => {
    if (!query) return text
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const parts = text.split(new RegExp(`(${escaped})`, 'gi'))
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase()
        ? <mark key={i} className="bg-amber-900/40 text-amber-300 rounded px-0.5">{part}</mark>
        : part
    )
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={itemVariants} className="flex items-center gap-3 mb-4 flex-wrap">
        <motion.h2
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="text-sm font-medium text-zinc-400 uppercase tracking-widest"
        >
          📊 Administración
        </motion.h2>

        <div className="flex items-center gap-1 bg-zinc-900/70 border border-zinc-800 rounded-lg p-0.5">
          {presets.map((p) => (
            <motion.button
              key={p.value}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setDatePreset(p.value)}
              className={`text-[11px] px-2.5 py-1 rounded-md transition-colors ${
                activePreset === p.value
                  ? "bg-zinc-700/70 text-white"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {p.label}
            </motion.button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div>
            <label className="text-[10px] text-zinc-600 block mb-0.5">Desde</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
              className="bg-zinc-900/70 border border-zinc-800 rounded-md px-2 py-1 text-xs text-white focus:outline-none focus:border-zinc-500 transition-all" />
          </div>
          <div>
            <label className="text-[10px] text-zinc-600 block mb-0.5">Hasta</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
              className="bg-zinc-900/70 border border-zinc-800 rounded-md px-2 py-1 text-xs text-white focus:outline-none focus:border-zinc-500 transition-all" />
          </div>
        </div>

        <motion.div
          whileHover={{ scale: 1.02 }}
          className="flex items-center gap-1.5 bg-zinc-900/70 border border-zinc-800 rounded-lg px-2.5 py-1"
        >
          <span className="text-[10px] text-zinc-600">🎯</span>
          {editingTarget ? (
            <input
              type="number"
              value={dailyTarget}
              onChange={(e) => setDailyTarget(Number(e.target.value))}
              onBlur={() => setEditingTarget(false)}
              onKeyDown={(e) => e.key === "Enter" && setEditingTarget(false)}
              autoFocus
              className="w-14 bg-transparent text-xs text-white outline-none tabular-nums"
            />
          ) : (
            <motion.span
              onClick={() => setEditingTarget(true)}
              className="text-xs text-zinc-400 cursor-pointer tabular-nums hover:text-white"
            >
              ${dailyTarget}/día
            </motion.span>
          )}
        </motion.div>

        <motion.button
          whileHover={{ scale: 1.03, color: "#fafafa", borderColor: "#3f3f46" }}
          whileTap={{ scale: 0.97 }}
          onClick={exportCSV}
          className="text-xs text-zinc-600 transition-colors bg-zinc-900/50 border border-zinc-800 rounded-md px-2.5 py-1 hover:border-zinc-600"
        >
          📄 CSV
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.03, color: "#fafafa", borderColor: "#3f3f46" }}
          whileTap={{ scale: 0.97 }}
          onClick={() => { setAuthenticated(false); setUser(""); setPass("") }}
          className="text-xs text-zinc-600 transition-colors bg-zinc-900/50 border border-zinc-800 rounded-md px-2.5 py-1 hover:border-zinc-600"
        >
          ⏻
        </motion.button>
      </motion.div>

      {loading && !data ? (
        <motion.div variants={containerVariants} className="grid grid-cols-5 gap-2 mb-6">
          {[1,2,3,4,5].map((i) => (
            <motion.div
              key={i}
              variants={itemVariants}
              className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-2.5 relative overflow-hidden"
            >
              <motion.div
                animate={{ x: ["-100%", "200%"] }}
                transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent"
              />
              <div className="w-14 h-3 rounded bg-zinc-800 mb-2" />
              <div className="w-20 h-5 rounded bg-zinc-800" />
            </motion.div>
          ))}
        </motion.div>
      ) : kpis.length > 0 && (
        <motion.div variants={containerVariants} className="grid grid-cols-5 gap-2 mb-6">
          {kpis.map((k, i) => {
            const c = kpiColorSets[i] ?? kpiColorSets[0]
            return (
              <motion.div
                key={k.label}
                variants={itemVariants}
                whileHover={{ y: -3, borderColor: c.border, boxShadow: `0 0 16px ${c.shadow}` }}
                style={{ background: c.bg, borderColor: c.borderDim }}
                className="rounded-lg p-2.5 transition-all duration-200"
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <motion.div
                    animate={{ scale: [1, 1.06, 1] }}
                    transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                    style={{ background: c.circleBg, color: c.border }}
                    className="w-5 h-5 rounded flex items-center justify-center text-[10px]"
                  >
                    {k.icon}
                  </motion.div>
                  <span className="text-[10px] font-medium tracking-wide text-zinc-500 uppercase">{k.label}</span>
                </div>
                <div className="text-white text-base font-semibold">
                  <AnimatedNumber value={k.value} />
                </div>
                {k.trend && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="mt-0.5"
                  >
                    {k.trend}
                  </motion.div>
                )}
              </motion.div>
            )
          })}
        </motion.div>
      )}

      {data?.kpi && (
        <motion.div variants={itemVariants} className="bg-zinc-900/70 backdrop-blur-sm border border-zinc-800 rounded-lg p-3 mb-6">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-medium tracking-wide text-zinc-500 uppercase">🎯 Meta del período</span>
            <span className="text-xs text-zinc-400 tabular-nums">
              ${Number(kpi.ventas_totales).toLocaleString()} <span className="text-zinc-600">/</span> ${periodTarget.toLocaleString()}
            </span>
          </div>
          <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 1.2, ease: "easeOut" }}
              className="h-full rounded-full bg-gradient-to-r from-[#ff6b35] to-[#a78bfa]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-[10px] text-zinc-600">{progressPct.toFixed(0)}% completado</span>
            <span className="text-[10px] text-zinc-600">${dailyTarget}/día</span>
          </div>
        </motion.div>
      )}

      {data && (
        <motion.div variants={containerVariants}>
          <motion.div
            variants={containerVariants}
            className="grid grid-cols-2 gap-4 mb-4"
          >
            <motion.div
              custom={0} variants={chartVariants}
              whileHover={{ y: -2, borderColor: "#525252", boxShadow: "0 0 30px rgba(0,0,0,0.3)" }}
              className="bg-zinc-900/70 backdrop-blur-sm border border-zinc-800 rounded-lg p-4"
            >
              <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-4">Ventas por Día</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.ventas_dia}>
                  <defs>
                    <linearGradient id="barVentas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ff6b35" stopOpacity={1} />
                      <stop offset="100%" stopColor="#ff6b35" stopOpacity={0.15} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" />
                  <XAxis dataKey="dia" tick={{ fontSize: 11, fill: "#525252" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#525252" }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <ReferenceLine y={ventasMean} stroke="#525252" strokeDasharray="4 4" strokeWidth={1} />
                  <Bar dataKey="ventas" fill="url(#barVentas)" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
            <motion.div
              custom={1} variants={chartVariants}
              whileHover={{ y: -2, borderColor: "#525252", boxShadow: "0 0 30px rgba(0,0,0,0.3)" }}
              className="bg-zinc-900/70 backdrop-blur-sm border border-zinc-800 rounded-lg p-4"
            >
              <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-4">Pedidos por Día</h3>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={data.ventas_dia}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" />
                  <XAxis dataKey="dia" tick={{ fontSize: 11, fill: "#525252" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#525252" }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="pedidos" stroke="#a78bfa" strokeWidth={2} dot={{ r: 3, fill: "#a78bfa" }} />
                </LineChart>
              </ResponsiveContainer>
            </motion.div>
          </motion.div>

          <motion.div
            variants={containerVariants}
            className="grid grid-cols-2 gap-4 mb-4"
          >
            <motion.div
              custom={2} variants={chartVariants}
              whileHover={{ y: -2, borderColor: "#525252", boxShadow: "0 0 30px rgba(0,0,0,0.3)" }}
              className="bg-zinc-900/70 backdrop-blur-sm border border-zinc-800 rounded-lg p-4"
            >
              <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-4">Productos Más Vendidos</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={data.productos} layout="vertical">
                  <defs>
                    <linearGradient id="barProductos" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#a78bfa" stopOpacity={1} />
                      <stop offset="100%" stopColor="#a78bfa" stopOpacity={0.15} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#525252" }} />
                  <YAxis type="category" dataKey="producto" tick={{ fontSize: 11, fill: "#a1a1aa" }} width={140} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="cantidad" fill="url(#barProductos)" radius={[0, 2, 2, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
            <motion.div
              custom={3} variants={chartVariants}
              whileHover={{ y: -2, borderColor: "#525252", boxShadow: "0 0 30px rgba(0,0,0,0.3)" }}
              className="bg-zinc-900/70 backdrop-blur-sm border border-zinc-800 rounded-lg p-4"
            >
              <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-4">Métodos de Pago</h3>
              {data?.pagos?.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={data.pagos} dataKey="monto" nameKey="metodo" cx="50%" cy="50%" innerRadius={60} outerRadius={90}>
                    <Cell fill="#34d399" />
                    <Cell fill="#a78bfa" />
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[280px] text-zinc-600 text-xs">
                  Sin datos de pago en este período
                </div>
              )}
            </motion.div>
          </motion.div>

          <motion.div
            custom={4} variants={chartVariants}
            whileHover={{ y: -2, borderColor: "#525252", boxShadow: "0 0 30px rgba(0,0,0,0.3)" }}
            className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 mb-4"
          >
            <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-4">Estado de Pedidos</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.estados} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 11, fill: "#525252" }} />
                <YAxis type="category" dataKey="label" tick={{ fontSize: 11, fill: "#a1a1aa" }} width={120} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="cant" radius={[0, 2, 2, 0]}>
                  {data.estados?.map((_: any, i: number) => (
                    <Cell key={i} fill={["#fbbf24", "#a78bfa", "#34d399", "#ef4444"][i] || "#525252"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          {data?.horas_pico?.length > 0 && (
            <motion.div
              custom={5} variants={chartVariants}
              whileHover={{ y: -2, borderColor: "#525252", boxShadow: "0 0 30px rgba(0,0,0,0.3)" }}
              className="bg-zinc-900/70 backdrop-blur-sm border border-zinc-800 rounded-lg p-4 mb-4"
            >
              <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-4">⏰ Horas Pico</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={data.horas_pico}>
                  <defs>
                    <linearGradient id="barHoras" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fbbf24" stopOpacity={1} />
                      <stop offset="100%" stopColor="#fbbf24" stopOpacity={0.15} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" />
                  <XAxis dataKey="hora" tick={{ fontSize: 11, fill: "#525252" }} tickFormatter={(h: any) => `${h}:00`} />
                  <YAxis tick={{ fontSize: 11, fill: "#525252" }} />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(h: any) => `${h}:00 - ${h}:59`} />
                  <Bar dataKey="pedidos" fill="url(#barHoras)" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
          )}

          <motion.div
            custom={6} variants={chartVariants}
            className="bg-zinc-900/70 backdrop-blur-sm border border-zinc-800 rounded-lg p-4"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Últimos Pedidos</h3>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Buscar por nombre, ID o producto..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-64 bg-zinc-900/70 border border-zinc-800 rounded-md px-3 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-all"
                />
                {searchTerm && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    onClick={() => setSearchTerm("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-white"
                  >
                    ✕
                  </motion.button>
                )}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-zinc-600 uppercase border-b border-zinc-800">
                    <th className="text-left py-2 pr-2 font-medium">ID</th>
                    <th className="text-left py-2 pr-2 font-medium">Cliente</th>
                    <th className="text-left py-2 pr-2 font-medium">Pedido</th>
                    <th className="text-right py-2 pr-2 font-medium">Total</th>
                    <th className="text-center py-2 pr-2 font-medium">Pago</th>
                    <th className="text-center py-2 pr-2 font-medium">Estado</th>
                    <th className="text-center py-2 pr-2 font-medium">Acción</th>
                    <th className="text-right py-2 font-medium">Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-zinc-600 text-sm">
                        {searchTerm ? "Sin resultados para tu búsqueda" : "No hay pedidos en este período"}
                      </td>
                    </tr>
                  ) : filteredOrders.map((o: any, i: number) => (
                    <motion.tr
                      key={o.pedido_id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.02, duration: 0.15 }}
                      whileHover={{ backgroundColor: "rgba(255,255,255,0.03)" }}
                      className="border-b border-zinc-900 transition-colors"
                    >
                      <td className="py-2 pr-2 text-xs text-zinc-600 font-mono">#{o.pedido_id}</td>
                      <td className="py-2 pr-2 text-zinc-300">
                        {searchTerm ? highlightMatch(o.nombre_cliente, searchTerm) : o.nombre_cliente}
                      </td>
                      <td className="py-2 pr-2 text-zinc-500 max-w-[200px] truncate">
                        {searchTerm ? highlightMatch(o.pedido, searchTerm) : o.pedido}
                      </td>
                      <td className="py-2 pr-2 text-right text-white font-medium tabular-nums">${o.total.toLocaleString()}</td>
                      <td className="py-2 pr-2 text-center">
                        <span className={`text-xs px-1.5 py-0.5 rounded ${o.metodo_pago === "Nequi" ? "bg-blue-900/30 text-blue-400" : "bg-emerald-900/30 text-emerald-400"}`}>{o.metodo_pago}</span>
                      </td>
                      <td className="py-2 pr-2 text-center">
                        <span className={`text-xs px-1.5 py-0.5 rounded ${
                          o.estado === "entregado" ? "bg-emerald-900/30 text-emerald-400" :
                          o.estado === "aprobado" ? "bg-purple-900/30 text-purple-400" :
                          o.estado === "pendiente" ? "bg-amber-900/30 text-amber-400" :
                          "bg-red-900/30 text-red-400"
                        }`}>{o.estado}</span>
                      </td>
                      <td className="py-2 pr-2 text-center">
                        {o.estado !== "entregado" && o.estado !== "rechazado" ? (
                          <div className="flex gap-1 justify-center">
                            {o.estado === "pendiente" && (
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => updateEstado(o.pedido_id, "aprobado")}
                                className="text-[10px] bg-purple-900/30 text-purple-400 px-1.5 py-0.5 rounded hover:bg-purple-900/50 transition-colors"
                              >
                                ✅ Ap.
                              </motion.button>
                            )}
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => updateEstado(o.pedido_id, "entregado")}
                              className="text-[10px] bg-emerald-900/30 text-emerald-400 px-1.5 py-0.5 rounded hover:bg-emerald-900/50 transition-colors"
                            >
                              ✅ Ent.
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => updateEstado(o.pedido_id, "rechazado")}
                              className="text-[10px] bg-red-900/30 text-red-400 px-1.5 py-0.5 rounded hover:bg-red-900/50 transition-colors"
                            >
                              ✕ Rech.
                            </motion.button>
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-700">—</span>
                        )}
                      </td>
                      <td className="py-2 text-right text-xs text-zinc-600">{new Date(o.fecha_hora).toLocaleString()}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="text-center text-xs text-zinc-700 pt-8 border-t border-zinc-900 mt-8"
      >
        <motion.span
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          ●
        </motion.span>{" "}
        Auto-refresh cada 30s
      </motion.div>
    </motion.div>
  )
}
