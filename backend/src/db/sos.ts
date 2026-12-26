import pool from './index';
export const initDB = () => pool.query(`
    CREATE TABLE IF NOT EXISTS sos_signals (
        id SERIAL PRIMARY KEY, device_id TEXT, status TEXT DEFAULT 'simulation',
        created_at TIMESTAMP DEFAULT NOW()
    )`);
export default pool;
