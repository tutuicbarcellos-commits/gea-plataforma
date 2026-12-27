import { expect, it } from "vitest";
import { distribuir, datasDisponiveis } from "../components/estudos/Apoio.jsx";
it("diferencia recuperação e pré-prova sem perder minutos", () => {
  expect(distribuir(100, 0.3, "Pré-prova")).toEqual([35, 30, 20, 15]);
  expect(distribuir(100, 0.3, "Recuperação")).toEqual([45, 25, 20, 10]);
  for (const modo of ["Recuperação", "Pré-prova", "Rotina"])
    for (const taxa of [0.3, 0.6, 0.9])
      for (const min of [10, 45, 180]) {
        const blocos = distribuir(min, taxa, modo);
        expect(Math.min(...blocos)).toBeGreaterThan(0);
        expect(blocos.reduce((a, b) => a + b)).toBe(min);
      }
});
it("pula dias indisponíveis e exclui a data da avaliação", () => {
  expect(datasDisponiveis("2026-12-25", "2027-01-01", [1, 3, 5])).toEqual([
    "2026-12-25",
    "2026-12-28",
    "2026-12-30",
  ]);
  expect(datasDisponiveis("2026-12-25", "2026-12-27", [])).toEqual([]);
  expect(datasDisponiveis("2026-12-25", "2026-12-25", [5])).toEqual([]);
});
