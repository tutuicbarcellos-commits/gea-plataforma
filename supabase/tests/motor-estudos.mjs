import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {pg_trgm} from '@electric-sql/pglite/contrib/pg_trgm';
const db=new PGlite({extensions:{pg_trgm}});
const a='10000000-0000-0000-0000-000000000001', b='10000000-0000-0000-0000-000000000002';
const query=async(s,args=[])=>(await db.query(s,args)).rows;
try {
 await db.exec("create role anon; create role authenticated; create schema auth; grant usage on schema auth to authenticated; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$select current_setting('test.uid')::uuid$$;");
 for (const file of ['0007_conecta_estudos','0008_motor_estudos']) await db.exec(await readFile(new URL('../migrations/'+file+'.sql',import.meta.url),'utf8'));
 await query("insert into auth.users values ($1),($2)",[a,b]);
 await db.exec("insert into estudos_recursos (ano,disciplina,assunto,titulo,etapa,fonte,ferramenta) values (6,'Matemática','Oculto','Oculto','Revisar','Teste','fracoes'); set role authenticated; set test.uid='"+a+"'");
 await query("insert into estudos_perfis values ($1,7)",[a]);
 const busca=(q,ano=6,d='',e='',pagina=0)=>query('select * from estudos_buscar($1,$2,$3,$4,$5)',[ano,d,e,q,pagina]);
 assert.equal((await busca('')).length,5);
 assert.equal((await busca('')).some(r=>r.assunto==='Oculto'),false);
 for(const termo of ['frações','fracoes','fraç','fracoez','numerador','denominador']) assert.ok((await busca(termo)).length,termo);
 assert.equal((await busca('velocidade constante',10,'Física','Assistir')).length,1);
 assert.equal((await busca('frações',6,'Português')).length,0);
 assert.equal((await busca('combinatória',11)).length,1);
 assert.equal((await busca('buracos negros')).length,0);
 assert.equal((await busca('',6,'','',1)).length,0);
 await assert.rejects(query("update estudos_recursos set publicado=true"),{code:'42501'});
 const inserir=(estado,ano=6,assunto='Frações')=>query("insert into estudos_sessoes(ano,disciplina,assunto,estado) values ($1,'Matemática',$2,$3) returning id",[ano,assunto,estado]);
 await assert.rejects(inserir('salvo',8));
 const [item]=await inserir('salvo');
 await assert.rejects(inserir('salvo',6,'FRACOES'),{code:'23505'});
 await query("update estudos_sessoes set estado='em andamento' where id=$1",[item.id]);
 await assert.rejects(inserir('em andamento'),{code:'23505'});
 await query("update estudos_sessoes set nota='Privada',estado='concluído' where id=$1",[item.id]);
 assert.ok((await query("select * from estudos_sessoes where inicio is not null and fim is not null"))[0]);
 assert.equal((await query("update estudos_sessoes set nota='Outra aba' where versao=1 returning id")).length,0);
 await assert.rejects(query("update estudos_sessoes set estado='salvo'"));
 await db.exec("set test.uid='"+b+"'");
 assert.equal((await query('select * from estudos_sessoes where id=$1',[item.id])).length,0);
 assert.equal((await query('delete from estudos_sessoes where id=$1 returning id',[item.id])).length,0);
 assert.equal((await query("update estudos_sessoes set nota='X' where id=$1 returning id",[item.id])).length,0);
 await db.exec("set test.uid='"+a+"'");
 for(let i=0;i<29;i++){await inserir('salvo');await query("delete from estudos_sessoes where estado='salvo'");}
 await assert.rejects(inserir('salvo'),/Limite de sessões/);
 await db.exec('set role anon');
 await assert.rejects(busca(''),{code:'42501'});
 console.log('OK: busca, relevância por filtro, paginação, visibilidade, estados, isolamento e cota após exclusão.');
} catch(e) { console.error(e.message,e.code,e.position);process.exitCode=1; }
finally {await db.close();}

