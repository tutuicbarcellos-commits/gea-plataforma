import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
const db = new PGlite({ extensions: { pg_trgm } });
const a = "10000000-0000-0000-0000-000000000001",
  b = "10000000-0000-0000-0000-000000000002";
const query = async (s, args = []) => (await db.query(s, args)).rows;
try {
  await db.exec(
    "create role anon; create role authenticated; create schema auth; grant usage on schema auth to authenticated; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$select current_setting('test.uid')::uuid$$;",
  );
  await db.exec(
    "create function public.e_administrador() returns boolean language sql stable as 'select current_setting(''test.admin'',true) = ''sim'''",
  );
  await db.exec(
    "create schema storage;create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(bucket_id text,name text);alter table storage.objects enable row level security;grant usage on schema storage to authenticated;grant insert,select on storage.objects to authenticated",
  );
  for (const file of [
    "0007_conecta_estudos",
    "0008_motor_estudos",
    "0009_dashboard_estudos",
    "0010_busca_todos_anos",
    "0012_trilhas",
    "0013_estudos",
    "0014_denuncias",
    "0015_questoes",
    "0016_retirada",
    "0017_canais",
  ])
    await db.exec(
      await readFile(
        new URL("../migrations/" + file + ".sql", import.meta.url),
        "utf8",
      ),
    );
  await query("insert into auth.users values ($1),($2)", [a, b]);
  const login = (id, admin = "nao") =>
    db.exec(
      "set role authenticated;set test.uid='" +
        id +
        "';set test.admin='" +
        admin +
        "'",
    );
  await login(a);
  const canal="insert into gea_canais(canal,nome) values('UC1234567890123456789012','Teste local')"
  await assert.rejects(query(canal))
  assert.equal((await query("select * from estudos_curriculo")).length, 85);
  const [res] = await query(
    "insert into estudos_contribuicoes(ano,disciplina,trimestre,assunto,titulo,resumo,autorizado) values(9,'Matemática',2,'Equações','Raízes','Teste de texto',true) returning id",
  );
  const path = b + ".pdf";
  const [pdf] = await query(
    "insert into estudos_contribuicoes(ano,disciplina,trimestre,assunto,titulo,arquivo,autorizado) values(9,'Matemática',2,'Equações','Quadrática',$1,true) returning id",
    [path],
  );
  await query("insert into storage.objects values('gea-resumos',$1)", [path]);
  await query(
    "insert into estudos_resultados(ano,assunto,disciplina,tipo,total,acertos,respostas) values(9,'Raízes','Matemática','teste',1,0,'[{}]')",
  );
  await query("insert into gea_pessoal(chave,valor) values('nota','{}')");
  await login(b);
  for (const tabela of [
    "gea_biblioteca",
    "storage.objects",
    "estudos_contribuicoes",
    "estudos_resultados",
    "gea_pessoal",
  ])
    assert.equal((await query("select * from " + tabela)).length, 0);
  const aprovar = (id) => query("select gea_moderar_revisao($1,true,0)", [id]);
  await assert.rejects(aprovar(res.id));
  await login(b, "sim");
  await query(canal)
  await aprovar(res.id);
  await aprovar(pdf.id);
  await login(b);
  assert.equal((await query("select * from gea_biblioteca")).length, 2);
  assert.equal((await query("select * from storage.objects")).length, 1);
  assert.ok(
    (
      await query(
        "select * from estudos_buscar_acervo(9,'Matemática','','Raízes',0)",
      )
    ).some((i) => i.leitura),
  );
  await query(
    "insert into gea_denuncias(material,motivo) values ($1,'Conferir conteúdo')",
    [res.id],
  );
  await query("insert into gea_pessoal(chave,valor) values($1,'{}')", [
    "resumo:" + res.id,
  ]);
  assert.equal((await query("select * from gea_resumos_favoritos")).length, 1);
  await assert.rejects(query("select gea_revisar_material($1)", [res.id]));
  await login(b, "sim");
  assert.equal((await query("select * from gea_revisar_denuncias")).length, 1);
  await login(a);
  await query("select gea_revisar_material($1,'Texto revisado')", [res.id]);
  await query("select gea_revisar_material($1)", [pdf.id]);
  await login(b);
  assert.equal((await query("select * from storage.objects")).length, 0);
  assert.equal((await query("select * from gea_biblioteca")).length, 0);
  await login(b, "sim");
  await assert.rejects(aprovar(res.id));
  await query("select gea_moderar_revisao($1,true,1)", [res.id]);
  console.log(
    "OK: grade, texto, referência de arquivo, moderação, busca, isolamento RLS",
  );
} finally {
  await db.close();
}
