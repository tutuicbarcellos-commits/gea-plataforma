import { it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import Banco from "../components/estudos/Banco.jsx";
import Biblioteca from "../components/estudos/Biblioteca.jsx";
import { supabase } from "../lib/supabase.js";
vi.mock("../lib/supabase.js", () => ({ supabase: { from: vi.fn() } }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
function setup() {
  const insert = vi.fn().mockResolvedValue({ error: null });
  const query = {
    insert,
    select: () => query,
    order: () => query,
    eq: () => query,
    range: () => query,
    like: () => query,
    abortSignal: async () => ({
      data: [
        {
          id: "1",
          ano: 9,
          disciplina: "Matemática",
          assunto: "Soma",
          pergunta: "2 + 2",
          opcoes: ["3", "4"],
          correta: "4",
          motivo: "Some duas unidades a 2.",
          fonte: "https://example.org",
        },
      ],
    }),
  };
  supabase.from.mockReturnValue(query);
  return insert;
}
it("grava a escolha e a explicação da questão importada", async () => {
  const insert = setup();
  render(<Banco ano={9} disciplina="Matemática" termo="Soma" />);
  fireEvent.click(screen.getByText("Praticar com questões de provas"));
  fireEvent.click(await screen.findByLabelText("3"));
  fireEvent.click(screen.getByText("Conferir resposta"));
  expect(await screen.findByText(/Some duas unidades/)).toBeTruthy();
  expect(insert.mock.calls[0][0].respostas[0]).toMatchObject({
    escolha: "3",
    certa: "4",
  });
});
it("envia resumo sem link e confirma apenas após persistência", async () => {
  const insert = setup();
  render(
    <Biblioteca
      aluno="a"
      ano={9}
      disciplinas={["Matemática"]}
      salvar={async (fn) => !(await fn()).error}
    />,
  );
  for (const [label, value] of [
    ["Título", "Minha aula"],
    ["Assunto", "Raízes"],
    ["Seu resumo", "Conteúdo para revisar"],
  ])
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByText("Enviar para moderação"));
  expect(await screen.findByText(/Material recebido/)).toBeTruthy();
  expect(insert.mock.calls[0][0]).toMatchObject({
    resumo: "Conteúdo para revisar",
    ano: 9,
    autorizado: true,
  });
});
import {lerCartoes} from '../components/estudos/Colecao.jsx'
it('valida as coleções antes de compartilhar',()=>{
 expect(lerCartoes('A :: B\nC :: D')).toHaveLength(2)
 expect(()=>lerCartoes('A sem resposta')).toThrow()
 expect(()=>lerCartoes('A :: B\n'.repeat(21))).toThrow()
})
