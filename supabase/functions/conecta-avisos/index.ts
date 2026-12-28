import {createClient} from 'npm:@supabase/supabase-js@2.49.8'
import push from 'npm:web-push@3.6.7'
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const headers={'Access-Control-Allow-Origin':'https://gea-plataforma.vercel.app','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS'}
const reply=(v:any,status=200)=>Response.json(v,{headers,status})
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers})
 if(req.method!=='POST')return reply({},405)
 try{
 const {acao,sub}=await req.json()
 const {data:cfg}=await db.from('gea_push_config').select('*').single().throwOnError()
 const interno=req.headers.get('x-gea-evento')===cfg.segredo
 let aluno=''
 if(!interno){
 const token=req.headers.get('Authorization')?.replace(/^Bearer /,'')
 if(!token)return reply({},401)
 const {data}=await db.auth.getUser(token)
 if(!data.user)return reply({},401)
 aluno=data.user.id
 }
 if(!cfg.chaves){
 await db.from('gea_push_config').update({chaves:push.generateVAPIDKeys()}).eq('id',true).is('chaves',null).throwOnError()
 cfg.chaves=(await db.from('gea_push_config').select('chaves').single().throwOnError()).data.chaves
 }
 const keys=cfg.chaves
 if(acao==='chave')return reply({key:keys.publicKey})
 push.setVapidDetails('https://gea-plataforma.vercel.app',keys.publicKey,keys.privateKey)
 const tabela='gea_push_dispositivos'
 if(interno&&acao==='evento'){
 const {data}=await db.from(tabela).select('dados').throwOnError()
 for(let i=0;i<data.length;i+=10)await Promise.allSettled(data.slice(i,i+10).map(async ({dados})=>{
 try{await push.sendNotification(dados,JSON.stringify({body:'Novo evento no calendário do GEA.'}),{TTL:3600,timeout:5000})}
 catch(e){if([404,410].includes(e.statusCode))await db.from(tabela).delete().eq('endpoint',dados.endpoint)}
 }))
 return reply({ok:true})
 }
 if(!aluno||typeof sub?.endpoint!=='string')return reply({},400)
 const u=new URL(sub.endpoint)
 if(u.protocol!=='https:'||u.port||u.username||u.password||!['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com'].includes(u.hostname))return reply({},400)
 if(acao==='remover'){await db.from(tabela).delete().eq('aluno',aluno).eq('endpoint',sub.endpoint).throwOnError();return reply({ok:true})}
 if(acao!=='ativar'||!sub.keys?.auth||!sub.keys?.p256dh)return reply({},400)
 const {count}=await db.from(tabela).select('*',{count:'exact',head:true}).eq('aluno',aluno).neq('endpoint',sub.endpoint).throwOnError()
 if(count>=5)return reply({},429)
 const dados={endpoint:u.href,keys:{auth:sub.keys.auth,p256dh:sub.keys.p256dh}}
 await db.from(tabela).upsert({aluno,endpoint:u.href,dados}).throwOnError()
 return reply({ok:true})
 }catch{return reply({erro:'Avisos indisponíveis'},500)}
})