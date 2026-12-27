import { it, expect } from "vitest";
import { agrupar } from "../components/estudos/Erros.jsx";
const criar = (dia, escolha = "A") => ({
  ano: 9,
  assunto: "Raízes",
  disciplina: "Matemática",
  criado: "2026-12-0" + dia + "T08:00:00Z",
  respostas: [
    { pergunta: "P", opcoes: ["A", "B"], certa: "A", motivo: "R", escolha },
  ],
});
it("só supera um erro depois de acertos em três datas diferentes", () => {
  const lista = [criar(3), criar(2), criar(2), criar(1, "B")];
  expect(agrupar(lista)[0].estado).toBe("Melhorando");
  expect(agrupar([criar(4), ...lista])[0].estado).toBe("Superado");
  expect(agrupar([criar(5, "B"), criar(4), ...lista])[0]).toMatchObject({
    estado: "Precisa revisar",
    n: 6,
    acertos: 4,
    dataErro: "2026-12-05",
  });
});
it("ignora notas antigas e questões sempre corretas", () =>
  expect(agrupar([{}, criar(1)])).toEqual([]));
