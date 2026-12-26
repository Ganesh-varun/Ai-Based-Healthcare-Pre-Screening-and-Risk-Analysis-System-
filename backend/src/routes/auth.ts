import { Router, RequestHandler } from 'express';
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import pool from '../db';

const derive = promisify(scrypt);
const digest = (value:string) => createHash('sha256').update(value).digest();
const router = Router();

export async function initAuth() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS demo_users (
            email text PRIMARY KEY, display_name text NOT NULL, salt text NOT NULL, password_hash bytea NOT NULL
        );
        CREATE TABLE IF NOT EXISTS demo_sessions (
            token_hash bytea PRIMARY KEY, role text NOT NULL CHECK(role IN ('user','admin')),
            expires_at timestamptz NOT NULL DEFAULT now() + interval '1 hour'
        );
    `);
}

router.post(['/signup','/login'], async (req,res) => {
    const {email, password, name} = req.body ?? {};
    if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        || typeof password !== 'string' || password.length < 12 || password.length > 128)
        return res.status(400).json({error:'Enter a valid email and a password of 12–128 characters.'});
    const id = email.toLowerCase();
    const admin = id === process.env.ADMIN_EMAIL?.trim().toLowerCase();
    if (req.path === '/signup') {
        if (typeof name !== 'string' || !name.trim() || name.length > 100)
            return res.status(400).json({error:'Enter a display name.'});
        const salt = randomBytes(16).toString('hex');
        const hash = await derive(password, salt, 64);
        if (admin || !(await pool.query('INSERT INTO demo_users VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
            [id,name.trim(),salt,hash])).rowCount)
            return res.status(409).json({error:'Account unavailable.'});
        return res.status(201).json({created:true});
    }
    const {rows:[user]} = await pool.query('SELECT salt,password_hash FROM demo_users WHERE email=$1',[id]);
    const hash = await derive(password,user?.salt ?? 'reserved',64) as Buffer;
    const valid = admin ? timingSafeEqual(digest(password),digest(process.env.ADMIN_PASSWORD ?? ''))
                        : user && timingSafeEqual(hash,user.password_hash);
    if (!valid) return res.status(401).json({error:'Invalid credentials.'});
    const token = randomBytes(32).toString('hex');
    const role = admin ? 'admin' : 'user';
    await pool.query('DELETE FROM demo_sessions WHERE expires_at <= now()');
    await pool.query('INSERT INTO demo_sessions(token_hash,role) VALUES ($1,$2)',[digest(token),role]);
    res.json({token,role});
});

const key = (header='') => digest(header.startsWith('Bearer ') ? header.slice(7) : '');
router.post('/logout',async (req,res)=>{
    await pool.query('DELETE FROM demo_sessions WHERE token_hash=$1',[key(req.headers.authorization)]);
    res.sendStatus(204);
});

export const requireAdmin: RequestHandler = async (req,res,next) => {
    const {rows:[session]} = await pool.query('SELECT role FROM demo_sessions WHERE token_hash=$1 AND expires_at>now()',[key(req.headers.authorization)]);
    if (!session) return res.status(401).json({error:'Sign in again.'});
    if (session.role !== 'admin') return res.status(403).json({error:'Admin access required.'});
    next();
};
router.get('/admin',requireAdmin,(_req,res)=>res.json({role:'admin'}));
export default router;
