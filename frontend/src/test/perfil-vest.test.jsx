import {vi,it,expect,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup,within} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import Vestibulares from '../pages/Vestibulares.jsx';
const db=vi.hoisted(()=>({id:'a',rows:new Map(),falha:false}));
vi.mock('../hooks/useAuth.jsx',()=>({useAuth:()=>({session:db.id?{user:{id:db.id}}:null})}));
vi.mock('../lib/supabase.js',()=>({supabase:{from:()=>{let aluno;const q={select:()=>q,eq:(k,v)=>{if(k==='aluno')aluno=v;return q},maybeSingle:async()=>({data:db.rows.get(aluno)}),upsert:async row=>{if(db.falha)return {error:true};db.rows.set(row.aluno,row);return {error:null}}};return q}}}));
const montar=()=>render(<MemoryRouter><Vestibulares/></MemoryRouter>);
const clicar=async texto=>fireEvent.click(await screen.findByText(texto));
const campo=(nome,value)=>fireEvent.change(screen.getByLabelText(nome),{target:{value}});
afterEach(()=>{cleanup();db.rows.clear();db.id='a';db.falha=false});
it('salva, reabre e separa contas',async()=>{
 montar();await clicar('Montar meu plano');campo('Curso desejado','Direito');campo('Seg','30');campo('Qua','60');
 fireEvent.click(within(screen.getByLabelText('Perfil do vestibulando')).getByText('UFRGS'));
 await clicar('Química');await clicar('Salvar perfil');
 expect(await screen.findByText('Direito')).toBeTruthy();
 await clicar('Seg · 30 min');expect(screen.getByRole('heading',{name:'Estequiometria'})).toBeTruthy();
 await clicar('Qua · 1 h');expect(screen.getByRole('heading',{name:'Interpretação de texto'})).toBeTruthy();
 cleanup();montar();expect(await screen.findByText('Direito')).toBeTruthy();
 cleanup();db.id='b';montar();expect(await screen.findByText('Montar meu plano')).toBeTruthy();expect(screen.queryByText('Direito')).toBeNull();
});
it('impede semana vazia e preserva formulário após falha',async()=>{
 montar();await clicar('Montar meu plano');await clicar('Salvar perfil');expect(await screen.findByRole('alert')).toBeTruthy();
 campo('Seg','45');db.falha=true;await clicar('Salvar perfil');await screen.findByText(/Não foi possível salvar/);expect(screen.getByLabelText('Seg').value).toBe('45');
 db.falha=false;await clicar('Salvar perfil');expect(await screen.findByText('Seg · 45 min')).toBeTruthy();
});
it('visitante consegue testar sem salvar',async()=>{
 db.id=null;montar();await clicar('Montar meu plano');campo('Dom','20');await clicar('Ver plano temporário');expect(await screen.findByText('Dom · 20 min')).toBeTruthy();expect(db.rows.size).toBe(0);
});
