import {vi} from 'vitest';
vi.mock('../hooks/useAuth.jsx',()=>({useAuth:()=>({session:null})}));
import {it,expect} from 'vitest';
import {render,screen,fireEvent} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import Vestibulares from '../pages/Vestibulares.jsx';
it('permite praticar nos doze temas e consultar a resposta',()=>{
 render(<MemoryRouter><Vestibulares/></MemoryRouter>);
 for(const nome of ['ENEM','UFRGS']){
 fireEvent.click(screen.getByRole('button',{name:nome}));
 const temas=document.querySelectorAll('.vest-corpo section button');
 expect(temas.length).toBe(6);
 for(const tema of temas){
 fireEvent.click(tema);
 fireEvent.click(screen.getByText('Conferir resposta'));
 expect(screen.getByRole('status').textContent.length).toBeGreaterThan(1);
 fireEvent.click(screen.getByText('Quero revisar'));
 }
 }
});
