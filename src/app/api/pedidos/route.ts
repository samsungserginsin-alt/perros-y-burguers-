import { query } from "@/lib/db"
import { NextRequest } from "next/server"

export async function GET() {
  try {
    const pedidos = await query(`
      SELECT pedido_id, nombre_cliente, telefono, ciudad, direccion,
             pedido, personalizaciones, total, metodo_pago, fecha_hora, estado
      FROM pedidos
      WHERE estado IN ('pendiente', 'aprobado')
        AND DATE(fecha_hora) = CURRENT_DATE
      ORDER BY
        CASE WHEN estado = 'pendiente' THEN 0 ELSE 1 END,
        fecha_hora ASC
    `)

    const resumen = await query(`
      SELECT
        COUNT(*) AS total_pedidos,
        COALESCE(SUM(total), 0) AS ventas,
        COUNT(*) FILTER (WHERE estado IN ('pendiente','aprobado')) AS en_cocina,
        COUNT(*) FILTER (WHERE estado = 'entregado') AS entregados
      FROM pedidos
      WHERE DATE(fecha_hora) = CURRENT_DATE
    `)

    const first = await query(`
      SELECT fecha_hora FROM pedidos
      WHERE estado IN ('pendiente', 'aprobado')
        AND DATE(fecha_hora) = CURRENT_DATE
      ORDER BY fecha_hora ASC LIMIT 1
    `)

    return Response.json({ pedidos, resumen: resumen[0], first: first[0] || null })
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { pedido_id, estado } = body
    await query(
      `UPDATE pedidos SET estado = '${estado}' WHERE pedido_id = '${pedido_id}' AND estado IN ('pendiente', 'aprobado')`
    )
    return Response.json({ success: true })
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 })
  }
}
