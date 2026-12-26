import express from 'express';
import pool from '../db/sos';

const router = express.Router();

router.post('/send', async (req, res) => {

    try {
        const result = await pool.query(
            `INSERT INTO sos_signals (device_id, status) 
             VALUES ($1, $2) RETURNING *`,
            ["demo", "simulation"]
        );
        res.status(201).json({ simulated:true, delivered:false, recorded:Boolean(result.rowCount) });
    } catch (err) {
        console.error("SOS log unavailable");
        res.status(500).json({ success: false, error: 'Database error' });
    }
});

export default router;
