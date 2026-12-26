import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 15000,
});

export const initDB = async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS sos_signals (
                id SERIAL PRIMARY KEY,
                device_id TEXT,
                status TEXT DEFAULT 'sent',
                created_at TIMESTAMP DEFAULT NOW()
            );
        `);
        console.log('✅ PostgreSQL Table Created or Verified: sos_signals');
    } catch (err) {
        console.error('❌ Error creating/verifying table:', err);
    }
};

export default pool;
