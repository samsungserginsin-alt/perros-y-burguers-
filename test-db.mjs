import pkg from 'pg'
const { Pool } = pkg

const pool = new Pool({
  host: 'aws-1-us-east-1.pooler.supabase.com',
  port: 6543,
  database: 'postgres',
  user: 'postgres.prmvnncomueimirpvnlu',
  password: 'Aria.2710*.*',
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000,
})

pool.query('SELECT 1 AS ok')
  .then(r => { console.log('OK:', JSON.stringify(r.rows)); process.exit(0) })
  .catch(e => { console.error('ERR:', e.message); process.exit(1) })
