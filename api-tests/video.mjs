import test from "node:test";
import assert from "node:assert/strict";
import { ordenar, videos, criarPesquisa } from "../api/videoaulas.mjs";
import { prepararConsulta, consultaSegura, relevancia } from "../backend/src/modules/estudos/pesquisa-educacional.mjs";

const id = (n) => ("vid"+String(n).padStart(8,"0"));
function aula(n, views = 1000, title = "Frações", duration = "PT12M", extra={}) {
  const video = id(n);
  return {
    id:video,
    snippet: { title, channelId: video, channelTitle: "Professora de Ciências", categoryId:"27", liveBroadcastContent: "none", ...extra },
    statistics: { viewCount: String(views) },
    contentDetails: { duration },
    status: { embeddable: true, privacyStatus: "public" },
  };
}
test("filtra por assunto, série, duração, idioma, região, duplicação e conteúdo educacional antes de ordenar", () => {
  const estrangeiro=aula(5);estrangeiro.snippet.defaultAudioLanguage="en";
  const restrito=aula(6);restrito.contentDetails.regionRestriction={blocked:["BR"]};
  const restritoIdade=aula(7);restritoIdade.contentDetails.contentRating={ytRating:"ytAgeRestricted"};
  const privada=aula(8);privada.status.privacyStatus="unlisted";
  const naoDidatico=aula(9,1e9,"Frações e sorteio","PT12M",{categoryId:"24",channelTitle:"Canal qualquer"});
  const irrelevante=aula(10,1e9,"Calor latente");
  const notEduc=aula(11,1e9,"Frações","PT12M",{categoryId:"24",channelTitle:"Canal aleatório"});
  const a=aula(1);
  const list=ordenar([a,a,aula(2,2000),aula(3,1e9,"Futebol"),aula(4,1e9,"Frações 7º ano"),
    aula(12,1e9,"Frações","PT15S"),estrangeiro,restrito,restritoIdade,privada,naoDidatico,irrelevante,notEduc],"frações",6);
  assert.deepEqual(list.map(i=>i.id),[id(2),id(1)]);
  assert.equal(list[0].tempo,720);
  assert.ok(list.every(i=>Number.isFinite(i.score) && i.imagem.startsWith("https://i.ytimg.com/")));
});
test("curadoria recebe peso entre aulas igualmente populares",()=>{
  assert.equal(ordenar([aula(1),aula(2)],"Frações",8,[id(2)])[0].id,id(2));
});
test("ano 0 permite séries diferentes e assuntos curtos exigem os termos necessários",()=>{
  assert.equal(ordenar([aula(1,500,"Frações 7º ano")],"Frações",0).length,1);
  assert.equal(ordenar([aula(1,500,"Calor latente")],"Calor sensível",0).length,0);
  assert.equal(ordenar([aula(1,500,"Equação do primeiro grau","PT10M",{description:"também veja equação do segundo grau"})],"Equação do segundo grau",0).length,0);
});
test("sinônimos, acentos e erro de digitação são reconhecidos",()=>{
  assert.equal(prepararConsulta("equação do 2º grau").principal,"equacao do segundo grau");
  assert.equal(prepararConsulta("como calcular probablidade").principal,"probabilidade");
  assert.equal(ordenar([aula(1,500,"Equação do segundo grau - aula")],"bhaskara",0).length,1);
  assert.equal(ordenar([aula(1,500,"Fotossíntese - explicação")],"fotosintese",0).length,1);
});
test("entrada protege identificadores típicos antes de consultar a fonte",()=>{
  for(const q of ["a","user@example.com",{},"https://example.org","999.999.999-99","(51) 99999-9999","www.example.com","abc\nxyz"]) assert.equal(consultaSegura(q),false);
  for(const q of ["pH","DNA","1ª lei de Mendel","O que é 2º grau","função x² + 2x"]) assert.equal(consultaSegura(q),true);
});
const env = {SUPABASE_URL:"https://example.invalid", SUPABASE_PUBLISHABLE_KEY:"teste", YOUTUBE_API_KEY:"teste"};
const resposta=(items)=>({ok:true,json:async()=>({items})});
function montar({source,authenticate=async()=>({id:"usuario-teste"}),readCurated=async()=>[],clock=()=>100000}={}){
  let calls=[];
  const fn=criarPesquisa({env,autenticar:authenticate,curadoria:readCurated,agora:clock,buscar:async(url,init)=>{
    calls.push({url,header:init.headers});
    const parsed=new URL(url);
    if(source)return source(parsed,init,calls);
    return parsed.pathname.endsWith("/search")?resposta([{id:{videoId:id(1)}},{id:{videoId:id(2)}},{id:{videoId:id(1)}}]):resposta([aula(1),aula(2,2000)]);
  }});
  return {fn,calls};
}
test("autenticação inválida não chama YouTube, e ano é validado",async()=>{
  const {fn,calls}=montar({authenticate:async()=>null});
  for(const q of ["a","user@example.com",{},"https://example.org"]) assert.equal((await fn({q,ano:6}))[0],400);
  for(const ano of [1,5,13,null,[],true])assert.equal((await fn({q:"frações",ano},"Bearer token"))[0],400);
  assert.equal((await fn({q:"frações",ano:6}))[0],401);
  assert.equal((await fn({q:"frações",ano:6},"Bearer token"))[0],401);
  assert.equal(calls.length,0);
});
test("consulta inédita faz só uma busca e uma consulta de detalhes, inclusive simultaneamente",async()=>{
  const {fn,calls}=montar({readCurated:async()=>{throw Error("sem tabela");}});
  const [a,b]=await Promise.all([fn({q:"Frações",ano:0},"Bearer token"),fn({q:"fracoes",ano:0,ordem:"views"},"Bearer token")]);
  assert.equal(a[0],200);assert.equal(b[0],200);
  assert.equal(calls.length,2);
  const search=new URL(calls[0].url);
  assert.equal(search.searchParams.get("safeSearch"),"strict");
  assert.equal(search.searchParams.get("videoEmbeddable"),"true");
  assert.equal(search.searchParams.get("relevanceLanguage"),"pt");
  assert.equal(search.searchParams.get("regionCode"),"BR");
  assert.equal(search.searchParams.has("key"),false);
  assert.equal(calls[0].header["X-Goog-Api-Key"],"teste");
  assert.deepEqual(b[1].map(x=>x.id),[id(2),id(1)]);
  assert.equal((await fn({q:"frações",ano:0},"Bearer token"))[0],200);
  assert.equal(calls.length,2);
});
test("não retorna conteúdo inventado para assunto sem resultados",async()=>{
  const {fn,calls}=montar({source:async()=>resposta([])});
  assert.deepEqual(await fn({q:"Assunto sem aula disponível",ano:0},"Bearer token"),[200,[]]);
  assert.equal(calls.length,1);
});
test("quota interrompe novas consultas e não mascara falha como ausência de resultados",async()=>{
  const {fn,calls}=montar({source:async()=>({ok:false,status:403,json:async()=>({error:{errors:[{reason:"quotaExceeded"}]}})})});
  assert.equal((await fn({q:"Geometria",ano:0},"Bearer token"))[1].codigo,"QUOTA");
  assert.equal((await fn({q:"Fotossíntese",ano:0},"Bearer token"))[1].codigo,"QUOTA");
  assert.equal(calls.length,1);
});
test("fonte falha com distinção de configuração e sem vazar credenciais",async()=>{
  let {fn}=montar({source:async()=>({ok:false,status:403,json:async()=>({error:{message:"chave secreta teste"}})})});
  assert.equal((await fn({q:"Geometria",ano:0},"Bearer token"))[1].codigo,"CONFIGURACAO");
  ({fn}=montar({source:async()=>{throw Error("chave secreta teste");}}));
  const result=await fn({q:"Geometria",ano:0},"Bearer token");
  assert.equal(result[1].codigo,"FONTE");
  assert.equal(JSON.stringify(result).includes("secreta"),false);
});
test("limite por usuário se aplica apenas a buscas novas e API key fica no servidor",async()=>{
  const {fn,calls}=montar({source:async()=>resposta([])});
  for(const q of ["Geometria","Fotossíntese","Trigonometria","Sociologia","História"])assert.equal((await fn({q,ano:0},"Bearer token"))[0],200);
  assert.equal((await fn({q:"Física",ano:0},"Bearer token"))[1].codigo,"LIMITE_USUARIO");
  assert.equal((await fn({q:"Geometria",ano:0},"Bearer token"))[0],200);
  assert.equal(calls.length,5);
});
test("configuração faltante não consulta nada",async()=>{
  const fn=criarPesquisa({env:{},autenticar:()=>{throw Error("impossível");}});
  assert.equal((await fn({q:"Frações",ano:0}))[0],503);
});
test("curadoria usa a sessão verificada no PostgREST e nunca no YouTube",async t=>{
  // Exercita o cliente real Supabase com transporte local simulado; sem rede.
  const token="sessao-sintetica";
  const curadoriaId=id(2);
  const chamadasCuradoria=[];
  t.mock.method(globalThis,"fetch",async (url,init)=>{
    chamadasCuradoria.push({url:String(url),auth:new Headers(init.headers).get("Authorization")});
    return new Response(JSON.stringify([{canal:curadoriaId}]),{status:200,headers:{"Content-Type":"application/json"}});
  });
  const chamadasYoutube=[];
  const fn=criarPesquisa({
    env, autenticar:async()=>({id:"usuario-teste"}),
    buscar:async(url,init)=>{
      chamadasYoutube.push({url,auth:new Headers(init.headers).get("Authorization")});
      return new URL(url).pathname.endsWith("/search")?
        resposta([{id:{videoId:id(1)}},{id:{videoId:curadoriaId}}]):
        resposta([aula(1),aula(2)]);
    },
  });
  const result=await fn({q:"Frações",ano:6},"Bearer "+token);
  assert.equal(result[0],200);
  assert.equal(chamadasCuradoria.length,1);
  assert.match(chamadasCuradoria[0].url,/\/rest\/v1\/gea_canais\?/);
  assert.equal(chamadasCuradoria[0].auth,"Bearer "+token);
  assert.ok(chamadasYoutube.every(c=>!c.auth));
  assert.equal(result[1][0].id,curadoriaId);
  assert.equal(result[1][0].curado,true);
});
