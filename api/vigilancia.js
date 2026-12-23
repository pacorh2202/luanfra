import {createRemoteJWKSet,jwtVerify} from 'jose';
import {list} from '@vercel/blob';
import {ImapFlow} from 'imapflow';
import {store} from '../lib/entrega.mjs';

const issuer='https://token.actions.githubusercontent.com';
const keys=createRemoteJWKSet(new URL(issuer+'/.well-known/jwks'));
const repo='pacorh2202/luanfra';
async function authorize(req){
 const auth=req.headers.authorization;
 if(!auth?.startsWith('Bearer '))return false;
 const {payload}=await jwtVerify(auth.slice(7),keys,{
  issuer,audience:'https://www.luanfra.com/api/vigilancia/',algorithms:['RS256'],maxTokenAge:'5m'
 });
 return payload.repository===repo && payload.ref==='refs/heads/main'
  && payload.workflow_ref===repo+'/.github/workflows/formularios.yml@refs/heads/main'
  && ['schedule','workflow_dispatch'].includes(payload.event_name);
}
async function inventory(prefix){
 const records=new Map();
 let cursor;
 do{
  const page=await list({prefix,limit:1000,cursor});
  for(const entry of page.blobs)records.set(entry.pathname.slice(prefix.length,-5),entry.uploadedAt);
  cursor=page.cursor;
 }while(cursor);
 return records;
}
export async function audit(requests,receipts,read=store.read,now=Date.now()){
 const problems=new Set(),tests={};
 for(const [id,time] of requests){
  const done=receipts.get(id);
  const kind=id.startsWith('81de6cb5-')?'consulta':id.startsWith('ee6b8dfc-')?'catalogo':null;
  const late=done && done-time>600000 && now-done<7200000;
  if(!kind&&!late&&(done||now-time<300000))continue;
  const row=await read('solicitudes/'+id+'.json');
  if(row?.id!==id||!['consulta','catalogo'].includes(row.tipo))throw Error('Registro');
  if(done&&kind===row.tipo&&row.empresa==='PRUEBA INTERNA WEB - IGNORAR'&&row.email==='operaciones@luanfra.com')tests[kind]=id;
  if(!done&&now-time>=300000)problems.add('pendiente-'+row.tipo);
  if(late)problems.add('demora-'+row.tipo);
 }
 return {tests,issues:[...problems]};
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('X-Robots-Tag','noindex');
 if(req.method!=='GET'||!(await authorize(req).catch(()=>false)))return res.status(401).end();
 const state={issues:[],tests:{}};
 try{
  Object.assign(state,await audit(await inventory('solicitudes/'),await inventory('entregadas/')));
 }catch{state.issues.push('almacenamiento')}
 const imap=new ImapFlow({host:'mail.luanfra.com',port:993,secure:true,logger:false,
  auth:{user:'operaciones@luanfra.com',pass:process.env.LUANFRA_IMAP_PASSWORD},
  connectionTimeout:9000,greetingTimeout:9000,socketTimeout:15000,disableAutoIdle:true});
 imap.on('error',()=>{});
 try{
  await imap.connect();
  await imap.mailboxOpen('INBOX',{readOnly:true});
 }catch{state.issues.push('buzon')}
 finally{imap.close()}
 return res.status(200).json(state);
}
