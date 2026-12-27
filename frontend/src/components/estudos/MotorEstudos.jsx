import AcervoLocal, {filtrarAulas} from './AcervoLocal.jsx';
import FontesEstudo from './FontesEstudo.jsx';
import ConsultaExterna from './ConsultaExterna.jsx';
import { useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase.js';
import { useSupabaseQuery } from '../../hooks/useSupabaseQuery.js';
import Fracoes from './Fracoes.jsx';
import Movimento from './Movimento.jsx';
import Leitura from './Leitura.jsx';
import Diario from './Diario.jsx';
import '../../styles/motor-estudos.css';

const etapas = ['Aprender','Assistir','Praticar','Revisar','Testar'];
const tamanhoPagina = 12;

export default function MotorEstudos({ aluno, anoPerfil, grade, rotulo, inicial = {} }) {
  const [ano, setAno] = useState(inicial.ano || 0);
  const [disciplina, setDisciplina] = useState(inicial.disciplina || '');
  const [etapa, setEtapa] = useState(inicial.etapa || '');
  const [termo, setTermo] = useState(inicial.termo || '');
  const [consulta, setConsulta] = useState(inicial.termo || '');
  const [pagina, setPagina] = useState(0);
  const [versao, setVersao] = useState(0);
  const [recarregar, setRecarregar] = useState(0);
  const [aberto, setAberto] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  const [externa, buscarExterna] = useState((inicial.termo || '').trim());
  const locais = filtrarAulas(termo,disciplina,ano,grade,etapa);
  const campo = useRef(null);
  useEffect(() => { if(inicial.diario) document.querySelector('.est-diario')?.scrollIntoView({block:'start'}); }, [inicial.diario]);
  const anos = [...new Set(grade.map(item => item.ano))].sort((a,b) => a-b);
  const disciplinas = [...new Set(grade.filter(item => !ano || item.ano === ano).map(item => item.disciplina))];
  const anoAssunto = ano || (grade.some(i => i.ano === anoPerfil && i.disciplina === disciplina) ? anoPerfil : grade.find(i => i.disciplina === disciplina)?.ano);

  useEffect(() => {
    const timer = setTimeout(() => {setConsulta(termo.trim()); setPagina(0);}, 250);
    return () => clearTimeout(timer);
  }, [termo]);

  const resultados = useSupabaseQuery(() => supabase.rpc('estudos_buscar_acervo', {
    p_ano: ano, p_disciplina: disciplina, p_etapa: etapa, p_termo: consulta, p_pagina: pagina,
  }), [ano, disciplina, etapa, consulta, pagina, recarregar]);
  const buscando = resultados.loading || termo.trim() !== consulta;

  function pesquisar(item) {
    setAno(item.ano);
    setDisciplina(item.disciplina);
    setTermo(item.assunto);
    buscarExterna(item.assunto.trim());
    setEtapa('');
    setPagina(0);
    setAberto(null);
    campo.current?.focus();
  }

  async function registrar(estado, assunto, materia, anoRegistro = anoAssunto) {
    setOcupado(true);
    setAviso('');
    try {
      const { error } = await supabase.from('estudos_sessoes').insert({ ano: anoRegistro, disciplina: materia, assunto, estado });
      if (error) throw error;
      setVersao(v => v + 1);
      setAviso(estado === 'salvo' ? 'Assunto salvo em Meu espaço de estudo.' : 'Sessão iniciada. Use Meu espaço de estudo para anotar e concluir.');
    } catch (erro) {
      const duplicado = estado === 'salvo' ? 'Esse assunto já está salvo.' : 'Conclua sua sessão em andamento para iniciar outra.';
      setAviso(erro.code === '23505' ? duplicado : erro.message?.includes('Limite de sessões') ?
        'Você atingiu o limite de registros por hora. Tente mais tarde.' : 'Não foi possível registrar o assunto. Tente novamente.');
    } finally { setOcupado(false); }
  }

  return <div className="est-motor">
    <section className="est-busca" aria-labelledby="est-busca-titulo">
      <BookOpen aria-hidden="true" size={32} />
      <h2 id="est-busca-titulo">O que você quer estudar?</h2>
      <form onSubmit={e => { e.preventDefault(); buscarExterna(termo.trim()); }}><label className="est-pesquisa"><Search aria-hidden="true" size={20} />
        <span className="visually-hidden">Pesquisar assunto no acervo</span>
        <input ref={campo} type="search" maxLength={100} placeholder="Pesquise um assunto" value={termo}
          onChange={e => {buscarExterna(''); setTermo(e.target.value); setAberto(null);}} />
      </label>
      <button disabled={termo.trim().length < 2}>Pesquisar materiais</button><small> A pesquisa também consulta a Wikipédia em português.</small></form>
      <div className="est-filtros">
        <label>Ano para consulta<select value={ano} onChange={e => {setAno(Number(e.target.value)); setDisciplina(''); setPagina(0); setAberto(null);}}>
          <option value={0}>Todos os anos</option>{anos.map(n => <option key={n} value={n}>{rotulo(n)}</option>)}
        </select></label>
        <label>Disciplina<select value={disciplina} onChange={e => {setDisciplina(e.target.value); setPagina(0); setAberto(null);}}>
          <option value="">Todas as disciplinas</option>{disciplinas.map(d => <option key={d}>{d}</option>)}
        </select></label>
        <label>Etapa<select value={etapa} onChange={e => {setEtapa(e.target.value); setPagina(0); setAberto(null);}}>
          <option value="">Todas as etapas</option>{etapas.map(e => <option key={e}>{e}</option>)}
        </select></label>
      </div>
    </section>
    <div className="est-colunas">
      <section className="card est-acervo" aria-labelledby="est-resultados">
        <h2 id="est-resultados">Acervo de estudos</h2>
        {pagina===0 && <AcervoLocal key={[termo,disciplina,ano,etapa].join('|')} lista={locais} etapa={etapa}/>}
        {externa.length>=2 && externa === termo.trim() && <ConsultaExterna key={externa} termo={externa} />}
        {buscando ? <p role="status">Pesquisando materiais…</p> : resultados.error ?
          <p role="alert">Não foi possível pesquisar. <button onClick={() => setRecarregar(v => v + 1)}>Tentar novamente</button></p> :
          <>
            {!resultados.data?.length && !locais.length && <p>Ainda não há material para essa seleção. Experimente outro termo ou remova os filtros.</p>}
            <ul className="est-lista">{resultados.data?.slice(0,tamanhoPagina).map(item => <li key={item.id}>
              <small>{item.etapa} · {item.disciplina} · {rotulo(item.ano)}</small>
              <h3>{item.titulo}</h3>
              <p>{item.assunto} · {item.fonte}</p>
              <div className="est-acoes">
                {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer">Abrir na fonte <ExternalLink size={14} aria-label="em outra aba" /></a>}
                {(item.ferramenta || item.leitura) && <button aria-expanded={aberto === item.id} onClick={() => setAberto(aberto === item.id ? null : item.id)}>
                  {aberto === item.id ? 'Fechar' : item.leitura ? 'Ler material' : 'Abrir laboratório'}</button>}
                <button disabled={ocupado} onClick={() => registrar('em andamento', item.assunto, item.disciplina, item.ano)}>Estudar agora</button>
                <button disabled={ocupado} onClick={() => registrar('salvo', item.assunto, item.disciplina, item.ano)}>Salvar assunto</button>
              </div>
              {aberto === item.id && item.ferramenta === 'fracoes' && <Fracoes />}
              {aberto === item.id && item.ferramenta === 'movimento' && <Movimento />}
              {aberto === item.id && item.leitura && <Leitura id={item.id} />}
            </li>)}</ul>
            <div className="est-acoes">
              {pagina > 0 && <button onClick={() => setPagina(pagina - 1)}>Página anterior</button>}
              {resultados.data?.length > tamanhoPagina && <button onClick={() => setPagina(pagina + 1)}>Próxima página</button>}
            </div>
          </>}
        {termo.trim().length >= 2 && <>
          <FontesEstudo termo={termo.trim()} disciplina={disciplina} serie={ano ? rotulo(ano) : null} />
          {disciplina ? <div className="est-acoes">
            <small>Registrar em {rotulo(anoAssunto)} · {disciplina}</small>
            <button disabled={ocupado} onClick={() => registrar('salvo', termo.trim(), disciplina)}>Salvar “{termo.trim()}” para depois</button>
            <button disabled={ocupado} onClick={() => registrar('em andamento', termo.trim(), disciplina)}>Estudar esse assunto</button>
          </div> : <p>Para registrar seu próprio assunto, selecione uma disciplina.</p>}
        </>}
        {(ano||disciplina||etapa||termo) ? <button onClick={()=>{setAno(0);setDisciplina('');setEtapa('');setTermo('');buscarExterna('');setPagina(0);setAberto(null);campo.current?.focus()}}>Limpar busca e filtros</button> : null}
        <p role="status">{aviso}</p>
      </section>
      <Diario aluno={aluno} versao={versao} renovar={() => setVersao(v => v + 1)} pesquisar={pesquisar} />
    </div>
  </div>;
}





