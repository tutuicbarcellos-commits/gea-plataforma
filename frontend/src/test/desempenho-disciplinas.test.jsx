import {it,expect,vi} from 'vitest';
import {render,screen,fireEvent} from '@testing-library/react';
import {Desempenho} from '../components/estudos/Trilha.jsx';
vi.mock('../hooks/useSupabaseQuery.js',()=>({useSupabaseQuery:()=>({loading:false,error:null,data:[
 {assunto:'Energia',disciplina:'Física',acertos:1,total:4,criado:'2026-12-21T12:00:00Z',tipo:'pratica'},
 {assunto:'Energia',disciplina:'Biologia',acertos:3,total:3,criado:'2026-12-21T12:00:00Z',tipo:'pratica'}
]})}));
it('não mistura assuntos de mesmo nome entre disciplinas e retoma a matéria correta',()=>{
 const retomar=vi.fn();
 render(<Desempenho aluno="sintetico" retomar={retomar}/>);
 expect(screen.getByRole('progressbar',{name:'Acertos em Energia · Física'}).value).toBe(1);
 expect(screen.getByRole('progressbar',{name:'Acertos em Energia · Biologia'}).value).toBe(3);
 fireEvent.click(screen.getByRole('button',{name:'Rever exemplos'}));
 expect(retomar).toHaveBeenCalledWith({termo:'Energia',disciplina:'Física',etapa:'Aprender'});
});
