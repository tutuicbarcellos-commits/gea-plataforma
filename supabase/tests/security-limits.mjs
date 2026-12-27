import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const db = new PGlite({ extensions: { pg_trgm } });
const ids = Array.from({ length: 6 }, (_, i) =>
  "20000000-0000-0000-0000-00000000000" + (i + 1),
);
const [author, peer, outsider, admin, noYear, bulk] = ids;
const rows = async (s, args = []) => (await db.query(s, args)).rows;
const login = async (id, isAdmin = false) => {
  await db.exec("reset role; set role authenticated");
  await rows("select set_config('test.uid',$1,false),set_config('test.admin',$2,false)", [
    id, isAdmin ? "sim" : "nao",
  ]);
};
const grade = (id, year) => rows(
  "insert into estudos_perfis(aluno,ano) values($1,$2) on conflict(aluno) do update set ano=excluded.ano",
  [id, year],
);
const contribution = (year, title, path = null) => rows(
  `insert into estudos_contribuicoes(ano,disciplina,trimestre,assunto,titulo,resumo,arquivo,autorizado)
   values($1,'Matemática',2,'Raízes teste privado',$2,$3,$4,true) returning id`,
  [year, title, path ? null : "Texto sintético para teste de isolamento.", path],
);
const approve = (id) => rows("select gea_moderar_revisao($1,true,0)", [id]);
const visible = async (id) => (await rows("select id from gea_biblioteca where id=$1", [id])).length;
const storage = async () => (await rows("select name from storage.objects where bucket_id='gea-resumos'")).length;
const copied = async () => (await rows(
  "select id from estudos_recursos where fonte='Biblioteca colaborativa'",
)).length;
const copiedSearch = async () => (await rows(
  "select * from estudos_buscar_acervo(0,'Matemática','','Raízes teste privado',0)",
)).filter((r) => r.fonte === "Biblioteca colaborativa").length;

try {
  await db.exec(`
    create role anon; create role authenticated; create schema auth;
    grant usage on schema auth to authenticated;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('test.uid',true),'')::uuid$$;
    create function public.e_administrador() returns boolean language sql stable as
      $$select auth.uid() is not null and current_setting('test.admin',true) = 'sim'$$;
    create schema storage;
    create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text);
    alter table storage.objects enable row level security;
    grant usage on schema storage to authenticated;
    grant select,insert on storage.objects to authenticated;
  `);
  for (const file of [
    "0007_conecta_estudos","0008_motor_estudos","0009_dashboard_estudos",
    "0010_busca_todos_anos","0012_trilhas","0013_estudos","0014_denuncias",
    "0015_questoes","0016_retirada","0017_canais","0018_security_limits",
  ]) {
    await db.exec(await readFile(new URL("../migrations/" + file + ".sql", import.meta.url), "utf8"));
  }
  for (const id of ids) await rows("insert into auth.users(id) values($1)", [id]);
  await login(author);
  await grade(author,9);
  const path = author + ".pdf";
  const [{ id: summary }] = await contribution(9,"Resumo sintético");
  const [{ id: pdf }] = await contribution(9,"PDF sintético",path);
  await rows("insert into storage.objects values('gea-resumos',$1)",[path]);
  await assert.rejects(contribution(8,"Envio em série alheia"));
  await assert.rejects(rows(
    "insert into estudos_contribuicoes(ano,disciplina,trimestre,assunto,titulo,url,autorizado) values(9,'Matemática',2,'Teste','Link bloqueado','https://pt.wikipedia.org/wiki/Teste',true)"
  ),/row-level security/);
  assert.equal((await rows("select gea_fonte_permitida('https://pt.wikipedia.org/wiki/Teste') as ok"))[0].ok,false);
  assert.equal((await rows("select gea_fonte_permitida('https://portaldaobmep.impa.br/') as ok"))[0].ok,true);
  assert.equal(await storage(),1,"Autor deve acessar arquivo pendente.");
  await login(peer);
  await grade(peer,9);
  assert.equal(await visible(summary),0,"Não aprovado nunca se torna público.");
  assert.equal(await storage(),0,"Outro estudante não lê arquivo pendente.");
  await assert.rejects(approve(summary),"Aluno não modera.");
  await login(outsider);
  await grade(outsider,8);
  await db.exec("reset role");
  const [{id:legadoWiki}] = await rows(
    "insert into estudos_contribuicoes(autor,ano,disciplina,trimestre,assunto,titulo,url,autorizado) values($1,9,'Matemática',2,'Teste','Legado wiki','https://pt.wikipedia.org/wiki/Teste',true) returning id",[admin]);
  const [{id:legadoPublicado}] = await rows(
    "insert into estudos_contribuicoes(autor,ano,disciplina,trimestre,assunto,titulo,url,autorizado,estado) values($1,9,'Matemática',2,'Teste','Legado publicado','https://pt.wikipedia.org/wiki/Teste',true,'Aprovado') returning id",[admin]);
  await login(admin,true);
  await assert.rejects(approve(legadoWiki),/Fonte não permitida/);
  await rows("select gea_moderar_revisao($1,false,0)",[legadoWiki]);
  assert.equal(await visible(legadoPublicado),0);
  await approve(summary);
  await approve(pdf);
  assert.equal(await visible(summary),1,"Admin modera mesmo sem ano no perfil.");
  assert.equal(await storage(),1);
  await login(peer);
  assert.equal(await visible(summary),1);
  assert.equal(await visible(pdf),1);
  assert.equal(await storage(),1);
  assert.equal(await copied(),1);
  assert.equal(await copiedSearch(),1);
  await rows("insert into gea_pessoal(chave,valor) values($1,'{}')",["resumo:"+summary]);
  assert.equal((await rows("select * from gea_resumos_favoritos")).length,1);
  await rows("insert into gea_denuncias(material,motivo) values($1,'Verificar texto')",[summary]);
  await login(outsider);
  assert.equal(await visible(summary),0,"Série não coincidente não lê resumo.");
  assert.equal(await storage(),0,"Série não coincidente não lê arquivo.");
  assert.equal(await copied(),0,"Série não coincidente não lê a cópia curricular.");
  assert.equal(await copiedSearch(),0,"Busca não contorna o acesso por série.");
  assert.ok((await rows("select * from estudos_buscar_acervo(6,'Matemática','','Frações',0)")).length>0,
    "Conteúdo curricular oficial continua acessível em outras séries.");
  await assert.rejects(rows("insert into gea_denuncias(material,motivo) values($1,'Alheio')",[summary]));
  assert.equal((await rows("select * from gea_pessoal")).length,0,"Itens pessoais isolados.");
  await login(noYear);
  assert.equal(await visible(summary),0);
  assert.equal(await copied(),0);
  assert.equal(await storage(),0);
  await assert.rejects(contribution(9,"Sem perfil"));
  await login(peer);
  await grade(peer,8);
  assert.equal(await visible(summary),0);
  assert.equal((await rows("select * from gea_resumos_favoritos")).length,0);
  await login(author);
  await grade(author,8);
  assert.equal(await visible(summary),0,"Biblioteca acompanha a série atual.");
  assert.equal((await rows("select * from estudos_contribuicoes")).length,2,"Autor preserva o próprio histórico.");
  assert.equal(await storage(),1,"Autor conserva acesso ao próprio arquivo.");
  await login(admin,true);
  assert.equal((await rows("select * from gea_revisar_denuncias")).length,1,"Admin preserva moderação entre séries.");
  await rows("select gea_revisar_material($1)",[pdf]);
  assert.equal(await visible(pdf),0,"Retirada remove acesso da biblioteca.");

  // 5 pedidos por 24h; o limite de uma conta não afeta outra.
  await login(peer);
  const monitoria = () => rows(
    "insert into gea_monitorias(ano,disciplina,assunto) values(9,'Matemática','Pedido sintético')",
  );
  for (let i=0; i<5; i++) await monitoria();
  await assert.rejects(monitoria(),/Limite de cinco pedidos/);
  await login(outsider);
  await monitoria();
  assert.equal((await rows("select * from gea_monitorias")).length,1);
  await login(admin,true);
  assert.equal((await rows("select * from gea_monitorias")).length,6);
  await rows("update gea_monitorias set retorno='Resposta da moderação'");

  // Dados sintéticos antigos inseridos pelo proprietário do banco para testar
  // o limite de denúncias em materiais diferentes, sem representar produção.
  await db.exec("reset role");
  const generated = await rows(
    `insert into estudos_contribuicoes(autor,ano,disciplina,trimestre,assunto,titulo,resumo,autorizado,estado,criado_em)
     select $1,9,'Matemática',1,'Teste','Material ' || i,'Texto sintético',true,
            'Aprovado',now()-interval '60 days'
     from generate_series(1,11) i returning id`,[admin],
  );
  await login(peer);
  await grade(peer,9);
  // Uma denúncia anterior (do mesmo estudante) já usa a primeira vaga.
  for (const item of generated.slice(0,9))
    await rows("insert into gea_denuncias(material,motivo) values($1,'Teste sintético')",[item.id]);
  await assert.rejects(rows(
    "insert into gea_denuncias(material,motivo) values($1,'Teste sintético')",[generated[9].id],
  ),/Limite de dez denúncias/);

  // Cota por bytes, UPSERT legítimo no limite e limpeza pelo próprio autor.
  await login(noYear);
  await rows(`insert into gea_pessoal(chave,valor)
    select 'grande:'||i,to_jsonb(repeat('x',64000)) from generate_series(1,32)i`);
  await assert.rejects(rows(
    "insert into gea_pessoal(chave,valor) values('extra',to_jsonb(repeat('x',64000)))",
  ),/Limite de itens pessoais/);
  await rows(`insert into gea_pessoal(aluno,chave,valor) values($1,'grande:1',to_jsonb(repeat('x',64000)))
    on conflict(aluno,chave) do update set valor=excluded.valor`,[noYear]);
  await rows("delete from gea_pessoal where chave='grande:2'");
  await rows("insert into gea_pessoal(chave,valor) values('extra',to_jsonb(repeat('x',64000)))");
  assert.equal((await rows("select count(*)::int n from gea_pessoal"))[0].n,32);
  await login(bulk);
  await rows(`insert into gea_pessoal(chave,valor)
    select 'pequeno:'||i,'{}'::jsonb from generate_series(1,1200)i`);
  await assert.rejects(rows("insert into gea_pessoal(chave,valor) values('item-extra','{}')"),/Limite de itens pessoais/);
  assert.equal((await rows("select count(*)::int n from gea_pessoal"))[0].n,1200);
  await db.exec("reset role; set role anon");
  for (const table of ["gea_biblioteca","estudos_contribuicoes","gea_pessoal","gea_monitorias","gea_denuncias"]) {
    await assert.rejects(rows("select * from "+table), "Anon não tem acesso a "+table);
  }
  console.log("OK: ano selecionado, busca/RLS, arquivos, moderação, favoritos, anon, cotas pessoais, monitoria e denúncias.");
} finally {
  await db.close();
}
