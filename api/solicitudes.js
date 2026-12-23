import {waitUntil} from '@vercel/functions';
import {recibir} from '../lib/recepcion.mjs';
import {store,deliver} from '../lib/entrega.mjs';
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const [status,data]=await recibir(req,store);
 if(status===200)waitUntil(deliver(data.id).catch(()=>console.error('Reintentar',data.id.slice(0,8))));
 res.status(status).json(data);
}
