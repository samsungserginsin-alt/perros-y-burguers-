export interface Pedido {
  pedido_id: string
  nombre_cliente: string
  telefono: string
  ciudad: string
  direccion: string
  pedido: string
  personalizaciones: string
  total: number
  metodo_pago: string
  fecha_hora: string
  estado: string
}

export interface Resumen {
  total_pedidos: number
  ventas: number
  en_cocina: number
  entregados: number
}

export interface VentaDia {
  dia: string
  pedidos: number
  ventas: number
  ticket_prom: number
}

export interface KPI {
  total_pedidos: number
  entregados: number
  activos: number
  ventas_totales: number
  ticket_promedio: number
}
