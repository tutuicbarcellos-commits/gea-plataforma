import { createClient } from "@supabase/supabase-js";
import { adequadoEducacional, consultaSegura, nivelCompativel, prepararConsulta, relevancia, resolverDisciplina } from "../backend/src/modules/estudos/pesquisa-educacional.mjs";

const DURACAO_CACHE = 60 * 60 * 1000;
const LIMITE_CACHE = 120;
const LIMITE_USUARIOS = 2000;
const MAX_CONCORRENCIA = 8;
const LIMITE_LOCAL_24H = 90; // Por instância. A cota efetiva é aplicada pelo Google.
const ID_VIDEO = /^[a-zA-Z0-9_-]{11}$/;
const idValido = id => typeof id === "string" && ID_VIDEO.test(id);
const falha = (status, codigo, erro) => [status, {codigo, erro}];
const quota = () => falha(429, "QUOTA", "A cota de videoaulas foi atingida. Tente mais tarde.");
const fonte = () => falha(502, "FONTE", "As videoaulas estão temporariamente indisponíveis.");
const authErro = () => falha(401, "AUTENTICACAO", "Entre na sua conta para buscar videoaulas.");
const limiteUsuario = () => falha(429, "LIMITE_USUARIO", "Aguarde um minuto antes de pesquisar novamente.");

export function ordenar(items, q, ano, confiaveis = []) {
  const consulta = prepararConsulta(q);
  const vistos = new Set();
  return (Array.isArray(items) ? items : [])
    .flatMap(({ id, snippet: s, contentDetails: c, statistics: v, status }) => {
      if (!idValido(id) || vistos.has(id) || !s?.title || !c?.duration || !v
        || typeof v.viewCount !== "string" || !/^\d+$/.test(v.viewCount)
        || !Number.isSafeInteger(Number(v.viewCount))
        || status?.embeddable !== true || status.privacyStatus !== "public"
        || s.liveBroadcastContent !== "none"
        || c.contentRating?.ytRating === "ytAgeRestricted"
        || v.viewCount === "0") return [];
      const idioma = s.defaultAudioLanguage || s.defaultLanguage;
      if (idioma && !/^pt(?:-|$)/i.test(idioma)) return [];
      if (c.regionRestriction?.blocked?.includes("BR") || (c.regionRestriction?.allowed && !c.regionRestriction.allowed.includes("BR"))) return [];
      const partes = c.duration.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
      if (!partes) return [];
      const [, h, m, seg] = partes;
      const tempo = (+h || 0) * 3600 + (+m || 0) * 60 + (+seg || 0);
      if (!Number.isFinite(tempo) || tempo < 120 || tempo > 6 * 3600) return [];
      if (!nivelCompativel(s.title, ano)) return [];
      const curado = confiaveis.includes(s.channelId);
      if (!adequadoEducacional(s, curado)) return [];
      const rel = relevancia(consulta, s.title, s.description);
      if (!rel) return [];
      vistos.add(id);
      const miniatura = s.thumbnails?.medium?.url;
      // Não retorna URLs arbitrárias da fonte. O id foi validado.
      const imagem = typeof miniatura === "string" && /^https:\/\/(?:i\.ytimg\.com|i[1-4]\.ytimg\.com|img\.youtube\.com)\//.test(miniatura)
        ? miniatura : "https://i.ytimg.com/vi/" + id + "/mqdefault.jpg";
      const views = Number(v.viewCount);
      const likes = /^\d+$/.test(v.likeCount || "") && Number.isSafeInteger(Number(v.likeCount)) ? Number(v.likeCount) : undefined;
      return [{
        id, titulo: s.title, canal: s.channelTitle || "", imagem,
        data: s.publishedAt, tempo, views, likes, rel, curado,
        serie: /\b[1-9]\s*[ºª°]?\s*(?:ano|série|serie)\b/i.test(s.title),
      }];
    })
    .map((v, _, todos) => {
      const max = Math.max(1, ...todos.map(x => x.views));
      const score = (35 * Math.log1p(v.views) / Math.log1p(max)
        + 45 * v.rel + 15 * Number(v.curado) + 5 * Number(v.serie)) / 100;
      return { ...v, score };
    })
    .sort((a, b) => b.score - a.score || b.views - a.views || a.id.localeCompare(b.id));
}

function supabaseClient(env, token) {
  // A chave do YouTube e os tokens dos alunos nunca são retornados no JSON.
  return createClient(env.SUPABASE_URL || env.VITE_SUPABASE_URL,
    env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { auth:{persistSession:false, autoRefreshToken:false, detectSessionInUrl:false},
      global: { ...(token ? {headers:{Authorization:"Bearer "+token}} : {}),
        fetch:(url, init={})=>fetch(url, {...init, signal:AbortSignal.any ? AbortSignal.any([init.signal, AbortSignal.timeout(3000)].filter(Boolean)) : AbortSignal.timeout(3000)}) } });
}
async function verificarUsuario(token, env) {
  const {data:{user},error} = await supabaseClient(env).auth.getUser(token);
  return error ? null : user;
}
async function lerCuradoria(token, env) {
  // A tabela ainda pode não existir no ambiente. A consulta opcional não
  // interrompe a busca, e as políticas do Supabase continuam sendo aplicadas.
  try {
    const {data,error} = await supabaseClient(env, token).from("gea_canais").select("canal").limit(150);
    return error ? [] : (data || []).map(i=>i.canal);
  } catch { return []; }
}

export function criarPesquisa({
  env=process.env, autenticar=verificarUsuario, curadoria=lerCuradoria,
  buscar= (...args)=>fetch(...args), agora=()=>Date.now(),
}={}) {
  const cache = new Map();
  const limites = new Map();
  const pendentes = new Map();
  const pesquisas24h = [];
  let bloqueioQuota = 0;
  let canaisCache = { ate:0, lista:[] };

  function respostaOrdenada(resultado, ordem) {
    if (resultado[0] !== 200 || ordem !== "views") return resultado;
    return [200, [...resultado[1]].sort((a,b)=>b.views-a.views || b.score-a.score)];
  }
  function limitar(id, agoraMs) {
    for (const [key, value] of limites) if (value.ate <= agoraMs) limites.delete(key);
    if (!limites.has(id) && limites.size >= LIMITE_USUARIOS) return null;
    const l = limites.get(id) || { n:0, misses:0, ate:agoraMs + 60000 };
    limites.set(id,l);
    if (++l.n > 30) return null;
    return l;
  }
  async function youtube(path, args) {
    const r = await buscar("https://www.googleapis.com/youtube/v3/"+path+"?"+new URLSearchParams(args),
      {headers:{"X-Goog-Api-Key":env.YOUTUBE_API_KEY},signal:AbortSignal.timeout(4500)});
    if (!r.ok) {
      let motivos = [];
      try { motivos = (await r.json()).error?.errors?.map(e=>e.reason) || []; } catch { /* Sem corpo JSON. */ }
      const code = motivos.some(m=>/quota|dailyLimit|rateLimit/i.test(m)) || r.status===429
        ? "QUOTA" : [400,401,403].includes(r.status) ? "CONFIGURACAO" : "FONTE";
      throw Object.assign(Error("Falha na fonte"), {code});
    }
    return (await r.json()).items || [];
  }
  async function consultarFonte(termo, ano, disciplina, token, now) {
    try {
      const consulta = prepararConsulta(termo);
      // Uma chamada search por consulta nova, seguida de uma chamada videos.
      // Não dispara pesquisa a cada tecla nem pagina automaticamente.
      const args = {
        part:"snippet",type:"video",
        q:[consulta.principal,disciplina,"videoaula", ano ? (ano > 9 ? "ensino médio" : "ensino fundamental") : ""].filter(Boolean).join(" "),
        safeSearch:"strict",relevanceLanguage:"pt",regionCode:"BR",
        order:"relevance",videoEmbeddable:"true",maxResults:"50",
      };
      const achados = await youtube("search",args);
      const ids = [...new Set(achados.map(x=>x.id?.videoId).filter(idValido))].slice(0,50);
      if (!ids.length) return [200, []];
      const atualizarCanais = async () => {
        if (canaisCache.ate <= now) {
          // Lista administrativa é pública dentro da Central. Evita depender
          // dela se a migração de curadoria ainda não tiver sido aplicada.
          const lista = await Promise.resolve().then(()=>curadoria(token,env)).catch(()=>[]);
          canaisCache={ate:now+5*60*1000,lista:Array.isArray(lista)?lista:[]};
        }
        return [...new Set([...(env.CANAIS_CURADOS || "").split(",").map(x=>x.trim()).filter(Boolean),...canaisCache.lista])];
      };
      const [candidatos,canais] = await Promise.all([
        youtube("videos",{part:"snippet,statistics,contentDetails,status",id:ids.join(",")}),
        atualizarCanais(),
      ]);
      const dados=ordenar(candidatos,termo,ano,canais);
      return [200,dados];
    } catch (e) {
      if (e.code === "QUOTA") {
        bloqueioQuota = agora() + 5*60*1000;
        return quota();
      }
      if (e.code === "CONFIGURACAO") return falha(503,"CONFIGURACAO","Videoaulas automáticas não estão disponíveis. Verifique a configuração da integração.");
      return fonte();
    }
  }

  return async function videos(body, authorization) {
    if (!(env.SUPABASE_URL || env.VITE_SUPABASE_URL) || !(env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY) || !env.YOUTUBE_API_KEY)
      return falha(503,"CONFIGURACAO","Videoaulas automáticas ainda não configuradas.");
    const q = body?.q;
    const ano = body?.ano === undefined ? 0 : Number(body.ano);
    const disciplina = typeof body?.disciplina === "string" || body?.disciplina === undefined ? resolverDisciplina(body?.disciplina) : undefined;
    if (!consultaSegura(q) || (body?.ano !== undefined && !["number","string"].includes(typeof body.ano)) || !Number.isInteger(ano) || !(ano === 0 || ano>=6 && ano<=12) || disciplina === undefined || (body?.ordem !== undefined && !["relevancia","views"].includes(body.ordem)))
      return falha(400,"ENTRADA","Informe somente o assunto escolar e selecione filtros válidos.");
    if (typeof authorization !== "string" || authorization.length > 10000 || !/^Bearer [^\s]+$/.test(authorization))
      return authErro();
    const token = authorization.slice(7);
    let user;
    try { user=await autenticar(token,env); } catch { return falha(503,"AUTENTICACAO","Não foi possível verificar sua sessão. Tente novamente."); }
    if (!user?.id) return authErro();

    const now = agora();
    const l = limitar(user.id, now);
    if (!l) return limiteUsuario();
    const termo = q.trim().replace(/\s+/g," ");
    const k = [ano,disciplina,prepararConsulta(termo).principal].join(":");
    const hit=cache.get(k);
    if (hit?.ate>now) {
      cache.delete(k);
      cache.set(k,hit);
      return respostaOrdenada(hit.resultado,body.ordem);
    }
    if (hit) cache.delete(k);
    if (pendentes.has(k)) return respostaOrdenada(await pendentes.get(k),body.ordem);
    if (++l.misses>5) return limiteUsuario();
    while (pesquisas24h.length && pesquisas24h[0]<=now-24*60*60*1000) pesquisas24h.shift();
    if (bloqueioQuota>now || pesquisas24h.length>=LIMITE_LOCAL_24H) return quota();
    if (pendentes.size>=MAX_CONCORRENCIA) return falha(503,"LIMITE","A pesquisa está ocupada. Tente novamente em instantes.");

    pesquisas24h.push(now);
    const promise=consultarFonte(termo,ano,disciplina,token,now);
    pendentes.set(k,promise);
    try {
      const resultado=await promise;
      if (resultado[0]===200) {
        if (cache.size>=LIMITE_CACHE) cache.delete(cache.keys().next().value);
        cache.set(k,{ate:agora()+(resultado[1].length?DURACAO_CACHE:10*60*1000),resultado});
      }
      return respostaOrdenada(resultado,body.ordem);
    } finally { pendentes.delete(k); }
  };
}

export const videos=criarPesquisa();
export default async function handler(req, res) {
  res.setHeader("Cache-Control","private, no-store");
  if (req.method!=="POST") {res.setHeader("Allow","POST");return res.status(405).end();}
  // Nenhum cabeçalho CORS amplo: a aplicação chama a função na mesma origem.
  const ct=req.headers["content-type"];
  if (!ct || !/^application\/json(?:;|$)/i.test(ct)) return res.status(415).json({codigo:"ENTRADA",erro:"Envie dados JSON."});
  const size=Number(req.headers["content-length"]);
  if (Number.isFinite(size)&&size>4096) return res.status(413).json({codigo:"ENTRADA",erro:"Consulta muito longa."});
  try {
    const [code,data]=await videos(req.body,req.headers.authorization);
    if (code===429) res.setHeader("Retry-After", data.codigo === "QUOTA" ? "300" : "60");
    return res.status(code).json(data);
  } catch { return res.status(502).json({codigo:"FONTE",erro:"Não foi possível pesquisar agora."}); }
}
