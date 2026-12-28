const el=id=>document.getElementById(id);
let biblioteca;
function carregar(){
 try{
  for(const key of Object.keys(localStorage).filter(k=>k.startsWith('gea-estudo-v1-'))){
   const data=JSON.parse(localStorage.getItem(key));
   el('lista').add(new Option('Cópia '+(el('lista').length+1)+' · '+new Date(data.date).toLocaleString('pt-BR'),key));
  }
 }catch{el('msg').textContent='Armazenamento indisponível.'}
 if(!el('lista').length){el('abrir').hidden=true;el('msg').textContent='Nenhuma cópia disponível. Com internet, entre no Conecta e abra Estudos offline para salvar materiais.'}
}
const normal=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function criar(tag,texto){const node=document.createElement(tag);node.textContent=texto;return node}
function mostrar(){
 const out=el('conteudo');out.replaceChildren();
 const tipo=el('tipo').value;
 for(const item of biblioteca[tipo]){
  if(!normal([item.disciplina,item.titulo,item.texto].join(' ')).includes(normal(el('busca').value.trim())))continue;
  const bloco=document.createElement('details');
  bloco.append(criar('summary',[item.disciplina,item.titulo].filter(Boolean).join(' · ')));
  if(item.texto)bloco.append(criar('p',item.texto));
  for(const [q,a] of item.cartoes||[]){
   if(tipo==='cards'){bloco.append(criar('p',a));continue}
   const card=document.createElement('details');card.append(criar('summary',q),criar('p',a));bloco.append(card);
  }
  out.append(bloco);
 }
 if(!out.childElementCount)out.append(criar('p','Nenhum material encontrado nesta categoria.'));
}
el('abrir').onsubmit=async e=>{
 e.preventDefault();
 try{
  const {salt,iv,data}=JSON.parse(localStorage.getItem(el('lista').value));
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(el('senha').value),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:new Uint8Array(salt),iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(iv)},key,Uint8Array.from(atob(data),v=>v.charCodeAt(0)));
  biblioteca=JSON.parse(new TextDecoder().decode(raw));mostrar();
  el('abrir').hidden=true;el('livros').hidden=false;el('msg').textContent='';
 }catch{el('msg').textContent='Confira a senha ou atualize a cópia com internet.'}
 finally{el('senha').value=''}
};
el('tipo').onchange=el('busca').oninput=mostrar;
function bloquear(){biblioteca=null;el('conteudo').replaceChildren();el('busca').value='';el('livros').hidden=true;el('abrir').hidden=!el('lista').length}
el('fechar').onclick=bloquear;window.addEventListener('pagehide',bloquear);carregar();
