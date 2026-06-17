import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Perros & Burgers",
  description: "Dashboard de cocina y administración",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  )
}
