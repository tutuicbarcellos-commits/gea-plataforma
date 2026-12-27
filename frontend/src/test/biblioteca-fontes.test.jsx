import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Biblioteca, { linkBiblioteca } from '../components/estudos/Biblioteca.jsx';
import { supabase } from '../lib/supabase.js';
vi.mock('../lib/supabase.js',()=>({supabase:{from:vi.fn(),rpc:vi.fn()}}));
afterEach(()=>{cleanup();vi.clearAllMocks()});

it.each([
  'https://pt.wikipedia.org/wiki/Exemplo',
  'https://WIKIMEDIA.ORG./foo',
  'https://www.wikidata.org/wiki/Q1',
  'https://wikipedia.org:443/',
  'https://permitido.org@pt.wikipedia.org/',
  'javascript:alert(1)', 'http://www.example.org/',
  'https://usuario:senha@www.example.org'
])('bloqueia fonte não permitida: %s', url=>expect(linkBiblioteca(url)).toBeNull());
it('normaliza link educacional que não pertence aos domínios bloqueados',()=>{
  expect(linkBiblioteca('https://www.example.org/a?q=wikipedia.org')).toBe('https://www.example.org/a?q=wikipedia.org');
});
function montar(dados, admin=false) {
  const chain={select:()=>chain,eq:()=>chain,order:()=>chain,range:async()=>({data:dados})};
  supabase.from.mockReturnValue(chain);
  const salvar=vi.fn(async()=>true);
  render(<Biblioteca aluno="teste" ano={6} disciplinas={['Matemática']} admin={admin} salvar={salvar} ocupado={false} versao={0} acervo={()=>{}}/>);
  return salvar;
}
it('não envia link da Wikipédia e comunica validação', async()=>{
  const salvar=montar([]);
  fireEvent.change(screen.getByLabelText('Formato'),{target:{value:'Link'}});
  fireEvent.change(screen.getByLabelText('Título'),{target:{value:'Material sintético'}});
  fireEvent.change(screen.getByLabelText('Assunto'),{target:{value:'Frações'}});
  fireEvent.change(screen.getByLabelText('Link HTTPS'),{target:{value:'https://pt.wikipedia.org/wiki/Exemplo'}});
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.submit(screen.getByRole('button',{name:'Enviar para moderação'}).closest('form'));
  expect(await screen.findByText(/não são aceitas/)).toBeTruthy();
  expect(salvar).not.toHaveBeenCalled();
});
it('oculta link legado e desabilita aprovação sem apagar material',async()=>{
  montar([{id:'1',revisao:1,titulo:'Material sintético',assunto:'Frações',disciplina:'Matemática',trimestre:1,estado:'Aguardando moderação',url:'https://pt.wikipedia.org/wiki/Exemplo'}],true);
  fireEvent.click(screen.getByRole('button',{name:'Moderação'}));
  expect(await screen.findByText(/Link indisponível/)).toBeTruthy();
  expect(screen.queryByRole('link',{name:'Abrir link'})).toBeNull();
  expect(screen.getByRole('button',{name:'Aprovar'}).disabled).toBe(true);
});
