import {get,put,list} from '@vercel/blob';
import {ImapFlow} from 'imapflow';
import nodemailer from 'nodemailer';
import {setTimeout as delay} from 'node:timers/promises';
import {normalizar} from './recepcion.mjs';

const options={access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'};
const address='operaciones@luanfra.com';
async function load(path){
 const item=await get(path,{access:'private',useCache:false});
 if(!item)return null;
 if(!item.stream)throw Error('lectura');
 return {body:await new Response(item.stream).json(),etag:item.blob.etag};
}
export const store={
 create:(path,content)=>put(path,content,options),
 async read(path){return (await load(path))?.body}
};

async function notify(data){
 const uid='<web-'+data.id+'@luanfra.com>';
 const title=data.tipo==='consulta'?'Consulta web':'Solicitud de catálogo';
 const lines=['Registro UTC: '+data.recibida,'Referencia: '+data.id,'Página: '+data.origen,
  'Empresa: '+data.empresa,'Correo: '+data.email,'Teléfono: '+(data.telefono||''),'',data.mensaje||''];
 const composer=nodemailer.createTransport({streamTransport:true,buffer:true,newline:'windows'});
 const {message}=await composer.sendMail({from:'Web Luanfra <'+address+'>',to:address,
  replyTo:/^[\w.+%-]+@[\w.-]+$/.test(data.email)?{address:data.email}:undefined,
  subject:title+' ['+data.id.slice(0,8).toUpperCase()+'] '+data.empresa.slice(0,80),
  messageId:uid,text:lines.join('\n'),disableFileAccess:true,disableUrlAccess:true});
 const client=new ImapFlow({host:'mail.luanfra.com',port:993,secure:true,logger:false,
  auth:{user:address,pass:process.env.LUANFRA_IMAP_PASSWORD},connectionTimeout:9000,
  greetingTimeout:9000,socketTimeout:15000,disableAutoIdle:true});
 client.on('error',()=>{});
 async function find(){
  const ids=await client.search({header:{'message-id':uid}},{uid:true});
  if(!Array.isArray(ids))throw Error('consulta');
  return ids;
 }
 try{
  await client.connect();
  await client.mailboxOpen('INBOX',{readOnly:true});
  if(!(await find()).length){
   await client.append('INBOX',message,[],new Date());
   await client.noop();
  }
  if(!(await find()).length)throw Error('sin confirmar');
 }finally{client.close()}
}

export async function deliver(id,send=notify,pauses=[0,1800,7000]){
 const name=id+'.json';
 if(await store.read('entregadas/'+name))return;
 const data=await store.read('solicitudes/'+name);
 if(!data||normalizar(data).id!==id)throw Error('registro');
 const key='reservas/'+name;
 const lock=await load(key);
 if(lock&&lock.body.until>Date.now())return;
 if(lock&&!lock.etag)throw Error('sin versión');
 try{
  await put(key,JSON.stringify({until:Date.now()+300000}),lock?{...options,allowOverwrite:true,ifMatch:lock.etag}:options);
 }catch{
  if((await store.read(key))?.until>Date.now())return;
  throw Error('reserva');
 }
 if(await store.read('entregadas/'+name))return;
 for(const pause of pauses){
  if(pause)await delay(pause);
  try{
   await send(data);
   await store.create('entregadas/'+name,JSON.stringify({fecha:new Date().toISOString()}));
   return;
  }catch(e){console.warn('Entrega pendiente',id.slice(0,8),String(e.code||e.name).slice(0,32))}
 }
 throw Error('pendiente');
}

async function names(prefix){
 let cursor;
 const result=new Set();
 do{
  const page=await list({prefix,cursor,limit:1000});
  for(const entry of page.blobs)result.add(entry.pathname.slice(prefix.length,-5));
  cursor=page.cursor;
 }while(cursor);
 return result;
}
export async function recover(){
 const [all,done]=await Promise.all([names('solicitudes/'),names('entregadas/')]);
 let errors=0;
 for(const id of all){
  if(!done.has(id))try{await deliver(id,notify,[0])}catch{errors++}
 }
 if(errors)throw Error('pendientes');
}
