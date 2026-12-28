import {useState} from 'react';
import {supabase} from '../lib/supabase.js';

export default function Offline({id}){
 const [msg,set]=useState(''),[busy,wait]=useState(false);
 async function baixar(e){
  e.preventDefault();
  const form=e.currentTarget,senha=form.senha.value;
  if(senha!==form.confirmar.value){set('As senhas precisam ser iguais.');return}
  wait(true);set('Preparando sua biblioteca…');
  try{
   if(!navigator.onLine)throw Error();
   await navigator.serviceWorker.register('/avisos-sw.js');
   const ready=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(reject,20000))]);
   const cache=await caches.open('gea-offline-v1');
   if(!ready||!(await cache.match('/estudar.html'))||!(await cache.match('/estudar.js')))throw Error();
   const {catalogoAulas}=await import('./estudos/catalogo.js');
   const aulas=catalogoAulas.map(({titulo,disciplina,conceito,exemplo,aprofundar,cartoes})=>({titulo,disciplina,texto:[conceito,exemplo,aprofundar].filter(Boolean).join('\n\n'),cartoes}));
   const [c,r]=await Promise.all([
    supabase.from('estudos_agenda').select('titulo,resposta,disciplina').eq('aluno',id).eq('tipo','cartao').limit(500),
    supabase.from('estudos_contribuicoes').select('titulo,resumo,disciplina').eq('autor',id).not('resumo','is',null).neq('estado','Arquivado').order('criado_em',{ascending:false}).limit(200)
   ]);
   if(c.error||r.error)throw Error();
   const resumos=r.data.filter(i=>!/^\[(Sala|Flashcards)\]/.test(i.titulo)).map(i=>({titulo:i.titulo,disciplina:i.disciplina,texto:i.resumo}));
   const cards=c.data.map(i=>({titulo:i.titulo,disciplina:i.disciplina,cartoes:[[i.titulo,i.resposta]]}));
   const enc=new TextEncoder(),salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
   const base=await crypto.subtle.importKey('raw',enc.encode(senha),'PBKDF2',false,['deriveKey']);
   const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt']);
   const data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify({aulas,resumos,cards}))));
   let raw='';for(let n=0;n<data.length;n+=8192)raw+=String.fromCharCode(...data.subarray(n,n+8192));
   localStorage.setItem('gea-estudo-v1-'+id,JSON.stringify({salt:[...salt],iv:[...iv],data:btoa(raw),date:Date.now()}));
   form.reset();set('Salvos neste aparelho: '+aulas.length+' aulas, '+resumos.length+' resumos e '+cards.length+' flashcards. Abra a biblioteca para conferir.');
  }catch{set('Não foi possível salvar. Confira a conexão, o espaço livre e se o navegador permite armazenamento local.')}
  finally{wait(false)}
 }
 return <div className="gea-recurso"><h2>Estudos offline</h2>
 <a href="/estudar.html">Abrir biblioteca salva</a>
 {id?<form onSubmit={baixar}><p>Guarde as aulas de texto, até 200 resumos enviados por você e 500 flashcards da agenda. Vídeos e anexos precisam de internet.</p>
 <p>Cada download substitui a cópia desta conta neste navegador. Escolha uma senha exclusiva para a cópia. Se esquecer, baixe de novo.</p>
 <label>Senha offline (mínimo de 8 caracteres)<input name="senha" type="password" minLength={8} required autoComplete="new-password"/></label>
 <label>Repita a senha<input name="confirmar" type="password" required autoComplete="new-password"/></label>
 <button disabled={busy}>Salvar ou atualizar neste aparelho</button>
 <button type="button" disabled={busy} onClick={()=>{if(window.confirm('Apagar a cópia offline desta conta neste aparelho?')){localStorage.removeItem('gea-estudo-v1-'+id);set('Cópia removida.')}}}>Apagar cópia</button></form>:<p>Entre na sua conta para baixar materiais.</p>}
 <p role="status">{msg}</p></div>
}
