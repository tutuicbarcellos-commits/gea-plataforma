import { createClient } from "@supabase/supabase-js";
const cache = new Map(),
  limites = new Map();
const limpar = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ");
export function ordenar(items, q, ano, confiaveis = []) {
  const vistos = new Set();
  const palavras = limpar(q)
    .split(/ +/)
    .filter(
      (x) =>
        x.length > 2 &&
        !["como", "uma", "das", "dos", "que", "para", "sobre"].includes(x),
    );
  return items
    .flatMap(({ id, snippet: s, contentDetails: c, statistics: v, status }) => {
      if (
        !id ||
        vistos.has(id) ||
        !s?.title ||
        !c?.duration ||
        !v ||
        !Number.isFinite(Number(v.viewCount)) ||
        !status?.embeddable ||
        status.privacyStatus !== "public" ||
        s.liveBroadcastContent !== "none" ||
        c.contentRating?.ytRating ||
        !v.viewCount
      )
        return [];
      if (s.defaultAudioLanguage && !/^pt(-|$)/i.test(s.defaultAudioLanguage))
        return [];
      if (
        c.regionRestriction?.blocked?.includes("BR") ||
        (c.regionRestriction?.allowed &&
          !c.regionRestriction.allowed.includes("BR"))
      )
        return [];
      const [, h, m, seg] =
        c.duration.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/) || [];
      const tempo = (+h || 0) * 3600 + (+m || 0) * 60 + (+seg || 0);
      const t = limpar(s.title),
        serie = t.match(/\b([1-9]) *(ano|serie)\b/);
      if (
        (ano <= 9 && t.includes("ensino medio")) ||
        (ano > 9 && t.includes("ensino fundamental")) ||
        tempo < 120 ||
        /shorts|patrocinado/.test(t) ||
        (serie && Number(serie[1]) !== (ano > 9 ? ano - 9 : ano))
      )
        return [];
      const rel = palavras.length
        ? palavras.filter((p) => t.includes(p)).length / palavras.length
        : 1;
      if (rel < 0.5) return [];
      vistos.add(id);
      return [
        {
          id,
          titulo: s.title,
          canal: s.channelTitle,
          imagem: s.thumbnails?.medium?.url,
          data: s.publishedAt,
          tempo,
          views: Number(v.viewCount),
          likes: v.likeCount,
          rel,
          curado: confiaveis.includes(s.channelId),
          serie: !!serie,
        },
      ];
    })
    .map((v, _, todos) => {
      const max = Math.max(1, ...todos.map((x) => x.views));
      const score =
        ((40 * Math.log1p(v.views)) / Math.log1p(max) +
          30 * v.rel +
          15 * Number(v.curado) +
          5 * Number(v.serie) +
          (v.likes
            ? 10 * Math.min(1, (v.likes * 20) / Math.max(1, v.views))
            : 0)) /
        (v.likes ? 100 : 90);
      return { ...v, score };
    })
    .sort((a, b) => b.score - a.score);
}
async function consultar(body, token) {
  const env = process.env;
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL,
    key = env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !env.YOUTUBE_API_KEY)
    return [503, { erro: "Videoaulas automáticas ainda não configuradas." }];
  const q =
      typeof body?.q === "string" ? body.q.trim().replace(/\s+/g, " ") : "",
    ano = Number(body?.ano);
  if (
    q.length < 2 ||
    q.length > 100 ||
    /@|https?:|\d{7}/i.test(q) ||
    !Number.isInteger(ano) ||
    ano < 6 ||
    ano > 12
  )
    return [400, { erro: "Use apenas o assunto escolar." }];
  if (
    typeof token !== "string" ||
    !token.startsWith("Bearer ") ||
    !token.slice(7).trim()
  )
    return [401, {}];
  const {
    data: { user },
  } = await createClient(url, key, {
    auth: { persistSession: false },
  }).auth.getUser(token.slice(7));
  if (!user) return [401, {}];
  const k = ano + ":" + q.toLowerCase(),
    now = Date.now(),
    hit = cache.get(k);
  if (hit?.ate > now) return [200, hit.dados];
  for (const [id, l] of limites) if (l.ate <= now) limites.delete(id);
  const l = limites.get(user.id) || { n: 0, ate: now + 60000 };
  limites.set(user.id, l);
  if (++l.n > 5)
    return [429, { erro: "Aguarde um minuto antes de pesquisar novamente." }];
  async function yt(path, args) {
    const r = await fetch(
      "https://www.googleapis.com/youtube/v3/" +
        path +
        "?" +
        new URLSearchParams(args),
      {
        headers: { "X-Goog-Api-Key": env.YOUTUBE_API_KEY },
        signal: AbortSignal.timeout(6500),
      },
    );
    if (!r.ok) throw Error("fonte indisponível");
    return (await r.json()).items || [];
  }
  const ids = (
    await yt("search", {
      part: "snippet",
      type: "video",
      q: q + " videoaula " + (ano > 9 ? "ensino médio" : "ensino fundamental"),
      safeSearch: "strict",
      relevanceLanguage: "pt",
      regionCode: "BR",
      videoEmbeddable: "true",
      maxResults: 25,
    })
  ).map((x) => x.id.videoId);
  const canais = (env.CANAIS_CURADOS || "").split(",").map(x=>x.trim()).filter(Boolean)
  if(ids.length){
    const db = createClient(url,key,{auth:{persistSession:false},global:{headers:{Authorization:token}}})
    const {data} = await db.from('gea_canais').select('canal')
    if(data) canais.push(...data.map(i=>i.canal))
  }
  const dados = ids.length
    ? ordenar(
        await yt("videos", {
          part: "snippet,statistics,contentDetails,status",
          id: ids.join(","),
        }),
        q,
        ano,
        canais,
      )
    : [];
  if (cache.size >= 120) cache.delete(cache.keys().next().value);
  cache.set(k, { ate: now + 3600000, dados });
  return [200, dados];
}
export async function videos(body, token) {
  try {
    return await consultar(body, token);
  } catch {
    return [502, { erro: "Fonte de vídeos indisponível." }];
  }
}
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const [code, data] = await videos(req.body, req.headers.authorization);
    res.status(code).json(data);
  } catch {
    res.status(502).json({ erro: "Fonte de vídeos indisponível." });
  }
}
