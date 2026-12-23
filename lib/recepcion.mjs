import {createHash} from 'node:crypto';
const clean=(value,max,multiline=false)=>{
  if(value==null)return '';
  if(typeof value!=='string'||value.length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)||(!multiline&&/[\r\n]/.test(value)))throw Error('invalid');
  return value.trim();
};
export function normalizar(data){
  const id=clean(data.id,36).toLowerCase();
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)||data._gotcha)throw Error('invalid');
  const tipo=data.tipo, empresa=clean(data.empresa,180),email=clean(data.email,254),origen=clean(data.origen,160);
  if(!['catalogo','consulta'].includes(tipo)||!/^\/(?:[a-z0-9-]+\/)?$/.test(origen)||!/^([^\s@<>]+)@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email))throw Error('invalid');
  const campos={id,tipo,origen,empresa,email};
  if(tipo==='consulta'){
    campos.telefono=clean(data.telefono,50);
    campos.mensaje=clean(data.mensaje,6000,true);
    if(!empresa||!campos.mensaje)throw Error('invalid');
  }else{
    if(data.privacidad!==true)throw Error('invalid');
    campos.privacidad=true;
  }
  return campos;
}
export async function recibir(req,store){
  if(req.method!=='POST')return [405,{}];
  if(req.headers.origin!=='https://www.luanfra.com'||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return [403,{}];
  let value;
  try{
    if(Number(req.headers['content-length'])>32768||Buffer.byteLength(JSON.stringify(req.body))>32768)return [413,{}];
    value=normalizar(req.body);
  }catch{return [400,{}]}
  const key='solicitudes/'+value.id+'.json';
  const fingerprint=createHash('sha256').update(JSON.stringify(value)).digest('hex');
  try{
    await store.create(key,JSON.stringify({...value,recibida:new Date().toISOString(),fingerprint}));
  }catch{
    try{
      const previous=await store.read(key);
      if(!previous)return [503,{}];
      if(previous.fingerprint!==fingerprint)return [409,{}];
    }catch{return [503,{}]}
  }
  return [200,{ok:true,id:value.id}];
}
