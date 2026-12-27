import { it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Evolucao } from "../components/estudos/Trilha.jsx";
it("agrega por segunda-feira em Porto Alegre e pondera pelos totais", () => {
  render(
    <Evolucao
      data={[
        { criado: "2026-12-21T01:00:00Z", acertos: 0, total: 1 },
        { criado: "2026-12-21T03:00:00Z", acertos: 3, total: 4 },
        { criado: "2026-12-22T04:00:00Z", acertos: 1, total: 1 },
      ]}
    />,
  );
  expect(
    screen.getByRole("meter", { name: "Semana de 14/12/2026" }).value,
  ).toBe(0);
  expect(
    screen.getByRole("meter", { name: "Semana de 21/12/2026" }).value,
  ).toBe(4);
  expect(screen.getByText(/4 acertos em 6 questões/)).toBeTruthy();
});
