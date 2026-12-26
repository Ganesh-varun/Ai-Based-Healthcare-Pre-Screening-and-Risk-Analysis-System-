import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import datasetRoutes, { ensureTable } from './routes/dataset';
import hospitalRoutes from './routes/hospitals';
import riskRoutes from './routes/risk-analysis';
import sosRoutes from './routes/sos';
import auth, { initAuth, requireAdmin } from './routes/auth';
import {initDB} from './db/sos';

export const app = express();
app.disable('x-powered-by');
if (process.env.RENDER === 'true') app.set('trust proxy',1);
app.use(helmet());
const origins = ['https://ai-based-healthcare-pre-screening-a.vercel.app'];
if (process.env.NODE_ENV !== 'production') origins.push('http://localhost:3000','http://127.0.0.1:3000');
app.use(cors({origin:origins}));
app.use((_req,res,next)=>{res.set('Cache-Control','no-store');next()});
const limit = (max:number)=>rateLimit({windowMs:60000,limit:max,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Too many requests. Retry in one minute.'}});
app.use('/api',limit(120));
app.use(express.json({limit:'32kb'}));
app.get('/',(_req,res)=>res.json({status:'online',endpoints:{upload:'/api/dataset/upload',summary:'/api/dataset/summary',sos:'/api/sos/send'}}));
app.use('/api/auth',limit(20),auth);
app.use('/api/dataset',requireAdmin,datasetRoutes);
app.use('/api/hospitals',hospitalRoutes);
app.use('/api/risk',riskRoutes);
app.use('/api/sos',limit(10),sosRoutes);
app.use((_req,res)=>res.status(404).json({error:'Not found'}));
const errors:express.ErrorRequestHandler = (err,req,res,_next)=>{
    const code = err.code==='LIMIT_FILE_SIZE' || err.status===413 ? 413 :
        err instanceof multer.MulterError || err.status===400 || (req.is('multipart/form-data') && /multipart|unexpected end of form/i.test(err.message)) ? 400 : 500;
    res.status(code).json({error:code===413?'Payload too large':code===400?'Invalid request':'Service unavailable'});
};
app.use(errors);
export async function initialize(){
    if (!process.env.DATABASE_URL) throw new Error('Missing database configuration');
    await Promise.all([ensureTable(),initAuth(),initDB()]);
}
if (require.main === module) initialize().then(()=>{
    app.listen(Number(process.env.PORT || process.env.BACKEND_PORT)||5000,'0.0.0.0');
}).catch(()=>{console.error('Check database configuration and schema permissions');process.exit(1)});
