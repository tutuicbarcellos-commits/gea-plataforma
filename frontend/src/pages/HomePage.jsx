import { carregarCapas } from '../lib/capas.js';
import IlustracaoEstudos from '../components/IlustracaoEstudos.jsx';
import AtividadeEstudo from '../components/AtividadeEstudo.jsx';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarDays, ClipboardCheck, Layers, ListChecks, Newspaper, Target, Timer, ChevronRight, Play } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { supabase } from '../lib/supabase.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useSupabaseQuery } from '../hooks/useSupabaseQuery.js';
import '../styles/inicio-painel.css';

const materias = [['Matemática','calculadora'],['Português','aberto'],['Física','atomo'],['Química','frasco'],['Biologia','dna'],['História','templo'],['Geografia','globo'],['Inglês','idioma'],['Literatura','literatura'],['Produção Textual','caneta'],['Filosofia','cerebro'],['Sociologia','grupo'],['Ensino Religioso','saber'],['Artes','paleta'],['Educação Física','tenis'],['Ciências da Natureza','microscopio']];
const atalhos = [[BookOpen,'Central de Estudos','/estudos'],[ClipboardCheck,'Exercícios','/estudos?abrir=praticar'],[Newspaper,'Resumos','/estudos?abrir=acervo'],[Layers,'Flashcards','/estudos?abrir=cartao'],[Target,'Trilhas','/estudos?abrir=acervo'],[ListChecks,'Meu planejamento','/estudos?abrir=tarefa']];
const data = inicio => new Date(inicio).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'});
function Painel({titulo,icone:Icone,children}) {
  return <section className="inicio-painel"><h2><Icone aria-hidden="true"/>{titulo}</h2>{children}</section>;
}
function Progresso({aluno}) {
  const metas = useSupabaseQuery(() => aluno ? supabase.from('estudos_agenda').select('concluido').eq('aluno',aluno).eq('tipo','meta') : Promise.resolve({data:[]}),[aluno]);
  const total = metas.data?.length || 0;
  const feitas = metas.data?.filter(m=>m.concluido).length || 0;
  const percentual = total ? Math.round(100*feitas/total) : 0;
  return <Painel titulo="Meu progresso" icone={Target}><div className="inicio-meta"><strong style={{'--progresso':percentual+'%'}}><span>{percentual}%</span></strong><div><b>Metas de estudo</b><p>{metas.loading ? 'Carregando…' : metas.error ? 'Metas indisponíveis.' : aluno ? feitas+' de '+total+' concluídas' : 'Entre para acompanhar suas metas.'}</p><Link to="/estudos?abrir=meta">Ver metas</Link></div></div></Painel>;
}
export default function HomePage() {
  usePageMeta({titulo:'Início',descricao:'Estudos, agenda escolar e notícias do GEA.'});
  const {perfil,session}=useAuth();
  const grade=useSupabaseQuery(async()=>{
    if(!session?.user?.id)return {data:[]}
    const p=await supabase.from('estudos_perfis').select('ano').eq('aluno',session.user.id).maybeSingle()
    if(!p.data?.ano)return {data:[]}
    return supabase.from('estudos_curriculo').select('disciplina').eq('ano',p.data.ano)
  },[session?.user?.id])
  const visiveis=grade.data?.length?materias.filter(([d])=>grade.data.some(x=>x.disciplina===d)):materias.slice(0,10)
  const agenda=useSupabaseQuery(()=>supabase.from('eventos').select('id,titulo,inicio').gte('inicio',new Date().toISOString()).order('inicio').limit(4),[]);
  const noticias=useSupabaseQuery(()=>carregarCapas(supabase.from('noticias').select('id,titulo,resumo,imagem_url').eq('publicado',true).order('publicado_em',{ascending:false}).limit(2)),[]);
  return <div className="inicio-gea"><div className="inicio-coluna">
    <section className="boas-vindas"><div><h1>Olá, {perfil?.nome?.trim().split(/\s+/)[0] || 'estudante'}!</h1><p>Tudo o que você precisa para sua vida escolar em um só lugar.</p><div className="hero-actions"><Link to="/estudos"><Play size={17}/> Começar a estudar</Link><Link to="/calendario"><CalendarDays size={17}/> Ver calendário</Link></div></div><IlustracaoEstudos/></section>
    <nav className="inicio-acessos" aria-label="Atalhos de estudo">{atalhos.map(([Icone,nome,url])=><Link key={nome} to={url}><Icone/>{nome}<ChevronRight size={14}/></Link>)}</nav>
    <div className="inicio-dupla"><Painel titulo="Minhas disciplinas" icone={BookOpen}><div className="inicio-materias">{visiveis.map(([nome,arte])=><Link key={nome} to={'/estudos?abrir=acervo&disciplina='+encodeURIComponent(nome)}><img alt="" src={'/estudos/'+arte+'.webp'}/>{nome}</Link>)}</div></Painel>
    <Painel titulo="Próximos compromissos" icone={CalendarDays}>{agenda.loading ? <p>Carregando agenda…</p> : agenda.error ? <p>Agenda indisponível.</p> : !agenda.data?.length ? <p>Nenhum compromisso agendado.</p> : agenda.data.map(e=><p key={e.id}><b>{e.titulo}</b> · {data(e.inicio)}</p>)}<Link to="/calendario">Ver calendário completo</Link></Painel></div>
    <Painel titulo="Últimas notícias do GEA" icone={Newspaper}>{noticias.loading ? <p>Carregando notícias…</p> : noticias.error ? <p>Jornal indisponível.</p> : !noticias.data?.length ? <p>Nenhuma notícia publicada.</p> : noticias.data.map(n=><article className="inicio-noticia" key={n.id}>{n.imagem_url && <img src={n.imagem_url} alt="" loading="lazy"/>}<div><Link to={'/jornal/'+n.id}>{n.titulo}</Link><p>{n.resumo}</p></div></article>)}<Link to="/jornal">Ver jornal</Link></Painel>
    </div><aside className="inicio-coluna"><Progresso key={session?.user?.id || 'visitante'} aluno={session?.user?.id}/>
    <AtividadeEstudo key={session?.user?.id || 'visitante'} aluno={session?.user?.id}/>
    <Link className="banner-metas" to="/estudos?abrir=meta"><svg className="banner-metas-ondas" viewBox="0 0 530 156" preserveAspectRatio="none" aria-hidden="true"><path d="M0 77C30 77 20 130 73 133L126 156H0Z" fill="var(--color-pink)"/><path d="M523 0C483 15 507 64 467 88C443 103 418 103 410 131L530 156V0Z" fill="var(--color-pink)"/><path d="M293 156C334 109 358 110 391 116C450 131 486 137 530 91V156Z" fill="var(--color-blue)"/><path d="M342 156C388 119 435 154 476 140C501 133 514 120 530 119V156Z" fill="var(--color-cyan)"/></svg><img className="banner-metas-alvo" alt="" src="/estudos/alvo.webp"/><span className="banner-metas-texto"><strong>Defina suas metas</strong><span>Organize seus estudos e acompanhe sua evolução.</span></span><span className="banner-metas-seta"><ChevronRight aria-hidden="true"/></span></Link><Link to="/apresentacao">Conheça o Grêmio Estudantil</Link></aside></div>;
}




