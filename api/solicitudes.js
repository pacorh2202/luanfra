import {put,get} from '@vercel/blob';
import {recibir} from '../lib/recepcion.mjs';
const store={
 create:(name,body)=>put(name,body,{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'}),
 async read(name){
  const saved=await get(name,{access:'private',useCache:false});
  return saved?.stream?new Response(saved.stream).json():null;
 }
};
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const [status,data]=await recibir(req,store);
 res.status(status).json(data);
}
