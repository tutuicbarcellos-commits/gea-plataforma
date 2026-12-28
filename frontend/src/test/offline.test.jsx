import {it,expect,vi} from 'vitest';
import {render,fireEvent,screen,waitFor} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import Offline from '../components/Offline.jsx';
vi.mock('../lib/supabase.js',()=>({supabase:{from:table=>{const q={select:()=>q,eq:()=>q,not:()=>q,neq:()=>q,order:()=>q,limit:async()=>({data:table==='estudos_agenda'?[{titulo:'Pergunta teste',resposta:'Resposta privada'}]:[{titulo:'Resumo teste',resumo:'Texto privado'}]})};return q}}}));
it('salva, recusa senha errada e permite estudar sem rede',async()=>{
 vi.stubGlobal('crypto',webcrypto);
 vi.stubGlobal('caches',{open:async()=>({match:async()=>true})});
 Object.defineProperty(navigator,'serviceWorker',{value:{register:async()=>{},ready:Promise.resolve({})},configurable:true});
 render(<Offline id="teste"/>);
 const form=document.querySelector('form');
 for(const n of ['senha','confirmar']){Object.defineProperty(form,n,{value:form.elements.namedItem(n)});form[n].value='teste-12345'}
 fireEvent.submit(form);
 await waitFor(()=>expect(screen.getByRole('status').textContent).toContain('90 aulas'),{timeout:5000});
 expect(localStorage.getItem('gea-estudo-v1-teste')).not.toContain('Texto privado');
 document.body.innerHTML=readFileSync('public/estudar.html','utf8');
 Function(readFileSync('public/estudar.js','utf8'))();
 const el=id=>document.getElementById(id);
 el('senha').value='errada';await el('abrir').onsubmit({preventDefault(){}});
 expect(el('livros').hidden).toBe(true);
 el('senha').value='teste-12345';await el('abrir').onsubmit({preventDefault(){}});
 expect(el('conteudo').children.length).toBe(90);
 for(const [tipo,t] of [['cards','Resposta privada'],['resumos','Texto privado']]){el('tipo').value=tipo;el('tipo').onchange();expect(el('conteudo').textContent).toContain(t)}
 el('fechar').click();expect(el('conteudo').textContent).toBe('');
 vi.unstubAllGlobals();
},10000);
