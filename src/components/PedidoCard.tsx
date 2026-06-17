"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import type { Pedido } from "@/lib/types"

function timeAgo(fecha: string) {
  const ms = Date.now() - new Date(fecha).getTime()
  const mins = Math.floor(ms / 60000)
  if (mins < 60) return `${mins} min`
  return `${Math.floor(mins / 60)}h ${mins % 60}m`
}

export default function PedidoCard({
  pedido,
  onListo,
  onDetail,
}: {
  pedido: Pedido
  onListo: (id: string) => void
  onDetail?: () => void
}) {
  const [clicked, setClicked] = useState(false)
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const ms = Date.now() - new Date(pedido.fecha_hora).getTime()
  const mins = Math.floor(ms / 60000)
  const esNequi = pedido.metodo_pago === "transferencia_nequi"
  const esAprobado = pedido.estado === "aprobado"

  const timeColor = mins < 15 ? "text-emerald-500" : mins < 30 ? "text-amber-500" : "text-red-500"
  const isLate = mins > 25
  const progressPct = Math.min((mins / 25) * 100, 100)
  const barColor = mins < 12 ? "#34d399" : mins < 20 ? "#fbbf24" : "#ef4444"

  const handleClick = () => {
    setClicked(true)
    setTimeout(() => setClicked(false), 300)
    onListo(pedido.pedido_id)
  }

  const handleTilt = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({ x: -y * 8, y: x * 8 })
  }

  const resetTilt = () => setTilt({ x: 0, y: 0 })

  return (
    <div
      onMouseMove={handleTilt}
      onMouseLeave={resetTilt}
      style={{
        perspective: "600px",
        transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        transition: "transform 0.08s ease-out",
      }}
    >
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.95 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        borderColor: isLate ? "rgba(239, 68, 68, 0.2)" : "#1a1a1a",
      }}
      exit={{ opacity: 0, y: -20, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 250, damping: 20 }}
      whileHover={{ y: -2, borderColor: "#3f3f46", transition: { duration: 0.15 } }}
      className="bg-zinc-900 border rounded-lg transition-shadow hover:shadow-lg hover:shadow-zinc-900/50"
    >
      <div className="flex">
        <motion.div
          layout
          style={{ background: esAprobado ? "#34d399" : (isLate ? "#ef4444" : "#fbbf24") }}
          className="w-1 shrink-0 rounded-full my-3 ml-3"
          animate={{ opacity: isLate ? [0.6, 1, 0.6] : 0.8 }}
          transition={isLate ? { repeat: Infinity, duration: 2 } : {}}
        />
        <div className="flex-1 p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="flex items-center justify-between mb-3"
        >
          <div className="flex items-center gap-2">
            <motion.span
              animate={isLate ? { scale: [1, 1.1, 1] } : {}}
              transition={{ repeat: Infinity, duration: 2 }}
              className={`text-xs font-mono ${timeColor}`}
            >
              ⏱ {timeAgo(pedido.fecha_hora)}
            </motion.span>
            <span className={`text-xs font-mono px-1.5 py-0.5 rounded ${
              esAprobado ? "bg-emerald-900/30 text-emerald-400" : "bg-amber-900/30 text-amber-400"
            }`}>
              {esAprobado ? "aprobado" : "pendiente"}
            </span>
            <span className={`text-xs font-mono px-1.5 py-0.5 rounded ${
              esNequi ? "bg-blue-900/30 text-blue-400" : "bg-emerald-900/30 text-emerald-400"
            }`}>
              {esNequi ? "nequi" : "efectivo"}
            </span>
          </div>
          <span className="text-xs text-zinc-700 font-mono">#{pedido.pedido_id}</span>
        </motion.div>

        <div className="flex items-start justify-between">
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 }}
            className="flex-1 min-w-0"
          >
            <motion.h3
              whileHover={{ x: 2 }}
              className="text-base font-medium text-white mb-1 cursor-pointer"
              onClick={onDetail}
            >
              {pedido.nombre_cliente}
            </motion.h3>
            <p className="text-sm text-zinc-400 truncate">{pedido.pedido}</p>

            {pedido.personalizaciones && !["ninguna", "", "Ninguna"].includes(pedido.personalizaciones) && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-xs text-zinc-500 mt-1 italic"
              >
                ✧ {pedido.personalizaciones}
              </motion.p>
            )}

            <div className="flex gap-4 mt-2 text-xs text-zinc-600">
              <span>📍 {pedido.direccion}{pedido.ciudad ? `, ${pedido.ciudad}` : ""}</span>
              <span>📱 {pedido.telefono}</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-center gap-4 ml-4 flex-shrink-0"
          >
            <motion.span
              key={pedido.total}
              initial={{ scale: 1.1 }}
              animate={{ scale: 1 }}
              className="text-lg font-semibold text-white tabular-nums"
            >
              ${pedido.total.toLocaleString()}
            </motion.span>
            <motion.button
              whileHover={{ scale: 1.05, backgroundColor: "#e4e4e7" }}
              whileTap={{ scale: 0.92 }}
              animate={clicked ? { scale: [1, 1.2, 0.9, 1] } : {}}
              transition={{ type: "spring", stiffness: 400, damping: 12 }}
              onClick={handleClick}
              className="bg-white text-black text-xs font-medium px-4 py-2 rounded-md transition-colors"
            >
              {clicked ? "✓" : "Listo"}
            </motion.button>
          </motion.div>
        </div>
        </div>
      </div>

      <div className="h-1 mx-3 mb-2 overflow-hidden rounded-full bg-zinc-800">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 1, ease: "linear" }}
          style={{ background: barColor }}
          className="h-full rounded-full"
        />
      </div>
    </motion.div>
    </div>
  )
}
