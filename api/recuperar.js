import {recover} from '../lib/entrega.mjs';
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 if(req.method!=='GET'||!process.env.CRON_SECRET||req.headers.authorization!=='Bearer '+process.env.CRON_SECRET)return res.status(401).end();
 try{await recover();res.status(204).end()}catch{res.status(503).end()}
}
