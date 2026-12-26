
import { Router, Request, Response } from 'express';
import { upload } from '../middleware/upload';
import { parse } from 'csv-parse';
import { pagination,pattern } from '../middleware/validation';
import { Readable } from 'stream';
import pool from '../db';

const router = Router();

// Ensure health_records table exists
export async function ensureTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS health_records (
            id SERIAL PRIMARY KEY,
            data JSONB NOT NULL,
            dataset_name TEXT NOT NULL,
            uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);
}
router.post('/upload', upload.single('dataset'), async (req,res) => {
    if (!req.file) return res.status(400).json({error:'Choose a CSV file up to 10 MiB.'});
    const datasetName = req.body.name ?? req.file.originalname;
    if (typeof datasetName !== 'string' || !datasetName.trim() || datasetName.length>150 || /[\x00-\x1f]/.test(datasetName))
        return res.status(400).json({error:'Invalid dataset name.'});
    const rows: string[] = [];
    let bytes=0;
    try {
        const text = new TextDecoder('utf-8',{fatal:true}).decode(req.file.buffer);
        if (text.includes('\0')) throw new Error();
        const parser = parse({
            bom:true, skip_empty_lines:true, trim:true, max_record_size:65536,
            columns:(headers:string[])=>{
                const names=headers.map(h=>h.trim());
                if (!names.length || names.length>128 || new Set(names.map(h=>h.toLowerCase())).size!==names.length ||
                    names.some(h=>!h || h.length>100 || /[\x00-\x1f]/.test(h) || ['__proto__','prototype','constructor'].includes(h)))
                    throw new Error();
                return names;
            }
        });
        Readable.from(text.match(/[\s\S]{1,16384}/gu) ?? []).pipe(parser);
        for await (const row of parser) {
            if (rows.length>=50000) throw new Error();
            if (!Object.values(row).some(v=>String(v).trim())) continue;
            const encoded=JSON.stringify(row);
            bytes+=Buffer.byteLength(encoded);
            if (bytes>24*1024*1024) throw new Error();
            rows.push(encoded);
        }
        if (!rows.length) throw new Error();
    } catch {
        return res.status(400).json({error:'Use valid UTF-8 CSV with unique nonempty headers, consistent columns and 1–50,000 nonempty rows (24 MiB expanded).'});
    }
    // A single statement commits all rows or none.

    await pool.query('INSERT INTO health_records(data,dataset_name) SELECT value,$1 FROM jsonb_array_elements($2::jsonb)',
        [datasetName.trim(),'['+rows.join(',')+']']);
    res.json({message:'Dataset uploaded',count:rows.length,datasetName:datasetName.trim()});
});
router.get('/summary', async (req: Request, res: Response) => {
    try {
        const result = await pool.query(`
            SELECT dataset_name as "_id", COUNT(*) as count, MAX(uploaded_at) as "lastUploaded"
            FROM health_records
            GROUP BY dataset_name
        `);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch summary' });
    }
});

router.get('/search', async (req: Request, res: Response) => {
    try {
        const query = req.query.q;
        if (typeof query !== 'string' || !query.trim() || query.length>120 || query.includes('\0')) return res.status(400).json({ error: 'Search query required' });

        // Simple ILIKE search on JSONB stringified content for now
        const result = await pool.query(
            'SELECT * FROM health_records WHERE data::text ILIKE $1 ORDER BY uploaded_at DESC,id DESC LIMIT 10',
            [pattern(query.trim())]
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to search records' });
    }
});

router.get('/records', async (req: Request, res: Response) => {
    try {
        if (!pagination(req.query.page ?? '1',req.query.limit ?? '50'))
            return res.status(400).json({error:'Invalid pagination. Limit must be 1–100.'});
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 50);
        const offset = (page-1)*limit;
        const result = await pool.query(
            'SELECT * FROM health_records ORDER BY uploaded_at DESC, id DESC LIMIT $1 OFFSET $2',
            [limit, offset]
        );
        const countRes = await pool.query('SELECT COUNT(*) FROM health_records');
        const total = parseInt(countRes.rows[0].count);

        res.json({
            records: result.rows,
            pagination: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch records' });
    }
});

export default router;
