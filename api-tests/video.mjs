import test from "node:test";
import assert from "node:assert/strict";
import { ordenar, videos } from "../api/videoaulas.mjs";
function aula(id, views = 1000, title = "Frações", duration = "PT12M") {
  return {
    id,
    snippet: { title, channelId: id, liveBroadcastContent: "none" },
    statistics: { viewCount: String(views) },
    contentDetails: { duration },
    status: { embeddable: true, privacyStatus: "public" },
  };
}
test("filtra por série, assunto, duração, idioma, região e duplicação antes de ordenar por popularidade", () => {
  const estrangeiro = aula("e");
  estrangeiro.snippet.defaultAudioLanguage = "en";
  const restrito = aula("r");
  restrito.contentDetails.regionRestriction = { blocked: ["BR"] };
  const a = aula("a");
  const list = ordenar(
    [
      a,
      a,
      aula("b", 2000),
      aula("c", 1e9, "Futebol"),
      aula("d", 1e9, "Frações 7º ano"),
      aula("f", 1e9, "Frações", "PT15S"),
      estrangeiro,
      restrito,
    ],
    "fracoes",
    6,
  );
  assert.deepEqual(
    list.map((i) => i.id),
    ["b", "a"],
  );
  assert.equal(list[0].tempo, 720);
  assert.ok(list.every((i) => Number.isFinite(i.score)));
});
test("curadoria recebe peso entre aulas igualmente populares", () => {
  assert.equal(ordenar([aula("a"), aula("b")], "Frações", 8, ["b"])[0].id, "b");
});
test("configuração, entrada e autenticação inválidas não chamam o YouTube", async () => {
  const vars = ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "YOUTUBE_API_KEY"];
  const orig = vars.map((k) => process.env[k]);
  try {
    delete process.env.YOUTUBE_API_KEY;
    assert.equal((await videos({}))[0], 503);
    vars.forEach((k) => (process.env[k] = "teste"));
    for (const q of ["a", "user@example.com", {}, "https://example.org"])
      assert.equal((await videos({ q, ano: 6 }))[0], 400);
    assert.equal((await videos({ q: "frações", ano: 6 }))[0], 401);
  } finally {
    vars.forEach((k, i) => {
      if (orig[i] === undefined) delete process.env[k];
      else process.env[k] = orig[i];
    });
  }
});
