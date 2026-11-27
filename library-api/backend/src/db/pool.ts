import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL must be set');
}

const pool = new Pool({ connectionString });

pool.on('error', (error: Error) => {
  console.error('Unexpected database pool error:', error);
});

export default pool;
