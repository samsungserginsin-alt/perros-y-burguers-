import { query } from "@/lib/db"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const from = searchParams.get("from") || new Date(Date.now() - 6 * 86400000).toISOString().split("T")[0]
    const to = searchParams.get("to") || new Date().toISOString().split("T")[0]

    const days = Math.max(1, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000))
    const prevFrom = new Date(new Date(from).getTime() - days * 86400000).toISOString().split("T")[0]
    const prevTo = from

    const kpi = await query(`
      SELECT
        COUNT(*) AS total_pedidos,
        COUNT(*) FILTER (WHERE estado = 'entregado') AS entregados,
        COUNT(*) FILTER (WHERE estado IN ('pendiente','aprobado')) AS activos,
        COALESCE(SUM(total), 0) AS ventas_totales,
        COALESCE(AVG(total), 0) AS ticket_promedio
      FROM pedidos
      WHERE DATE(fecha_hora) BETWEEN '${from}' AND '${to}'
    `)

    const prevKpi = await query(`
      SELECT
        COUNT(*) AS total_pedidos,
        COUNT(*) FILTER (WHERE estado = 'entregado') AS entregados,
        COUNT(*) FILTER (WHERE estado IN ('pendiente','aprobado')) AS activos,
        COALESCE(SUM(total), 0) AS ventas_totales,
        COALESCE(AVG(total), 0) AS ticket_promedio
      FROM pedidos
      WHERE DATE(fecha_hora) BETWEEN '${prevFrom}' AND '${prevTo}'
    `)

    const ventas_dia = await query(`
      SELECT DATE(fecha_hora) AS dia, COUNT(*) AS pedidos,
             COALESCE(SUM(total), 0) AS ventas, COALESCE(AVG(total), 0) AS ticket_prom
      FROM pedidos
      WHERE DATE(fecha_hora) BETWEEN '${from}' AND '${to}'
        AND estado != 'rechazado'
      GROUP BY dia ORDER BY dia
    `)

    const productos = await query(`
      SELECT TRIM(SPLIT_PART(item, ' x', 1)) AS producto,
             SUM(CAST(NULLIF(TRIM(SPLIT_PART(item, 'x', 2)), '') AS INTEGER)) AS cantidad
      FROM pedidos p, LATERAL unnest(string_to_array(p.pedido, ', ')) AS item
      WHERE p.estado IN ('aprobado', 'entregado')
        AND DATE(p.fecha_hora) BETWEEN '${from}' AND '${to}'
      GROUP BY 1 ORDER BY 2 DESC LIMIT 10
    `)

    const pagos = await query(`
      SELECT CASE WHEN metodo_pago = 'transferencia_nequi' THEN 'Nequi' ELSE 'Efectivo' END AS metodo,
             COUNT(*) AS cantidad, COALESCE(SUM(total), 0) AS monto
      FROM pedidos
      WHERE DATE(fecha_hora) BETWEEN '${from}' AND '${to}'
        AND estado != 'rechazado' AND metodo_pago IN ('efectivo', 'transferencia_nequi')
      GROUP BY metodo_pago
    `)

    const estados = await query(`
      SELECT CASE WHEN estado='pendiente' THEN '⏳ Pendiente' WHEN estado='aprobado' THEN '🟢 Aprobado'
                  WHEN estado='entregado' THEN '✅ Entregado' WHEN estado='rechazado' THEN '❌ Rechazado'
                  ELSE estado END AS label, COUNT(*) AS cant
      FROM pedidos WHERE DATE(fecha_hora) BETWEEN '${from}' AND '${to}'
      GROUP BY estado
      ORDER BY CASE estado WHEN 'pendiente' THEN 0 WHEN 'aprobado' THEN 1 WHEN 'entregado' THEN 2 ELSE 3 END
    `)

    const orders = await query(`
      SELECT pedido_id, nombre_cliente, pedido, total,
             CASE WHEN metodo_pago='transferencia_nequi' THEN 'Nequi' ELSE 'Efectivo' END AS metodo_pago,
             CASE WHEN estado='pendiente' THEN '⏳ Pendiente' WHEN estado='aprobado' THEN '🟢 Aprobado'
                  WHEN estado='entregado' THEN '✅ Entregado' WHEN estado='rechazado' THEN '❌ Rechazado'
                  ELSE estado END AS estado, fecha_hora
      FROM pedidos WHERE DATE(fecha_hora) BETWEEN '${from}' AND '${to}'
      ORDER BY fecha_hora DESC LIMIT 100
    `)

    const horas_pico = await query(`
      SELECT EXTRACT(HOUR FROM fecha_hora) AS hora, COUNT(*) AS pedidos
      FROM pedidos
      WHERE DATE(fecha_hora) BETWEEN '${from}' AND '${to}'
        AND estado != 'rechazado'
      GROUP BY hora ORDER BY hora
    `)

    return Response.json({ kpi: kpi[0], prevKpi: prevKpi[0], ventas_dia, productos, pagos, estados, orders, horas_pico })
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 })
  }
}
