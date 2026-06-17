import { Pool } from "pg"

const pool = new Pool({
  host: process.env.DB_HOST || "aws-1-us-east-1.pooler.supabase.com",
  port: Number(process.env.DB_PORT) || 6543,
  database: process.env.DB_NAME || "postgres",
  user: process.env.DB_USER || "postgres.prmvnncomueimirpvnlu",
  password: process.env.DB_PASS || "Aria.2710*.*",
  ssl: { rejectUnauthorized: false },
  max: 5,
  connectionTimeoutMillis: 8000,
  idleTimeoutMillis: 15000,
  query_timeout: 10000,
  allowExitOnIdle: true,
})

pool.on("error", (e) => console.error("pg pool error:", e.message))

export async function query(text: string) {
  const client = await pool.connect()
  try {
    const res = await client.query(text)
    return res.rows
  } finally {
    client.release()
  }
}
