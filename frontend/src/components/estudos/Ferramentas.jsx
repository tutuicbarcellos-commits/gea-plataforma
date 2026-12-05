import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { useSupabaseQuery } from '../../hooks/useSupabaseQuery.js';

export function Janela({ titulo, fechar, children }) {
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; el.showModal(); return () => el.close(); }, []);
  return <dialog ref={ref} className="ce-janela" aria-labelledby="ce-janela-titulo" onCancel={fechar}>
    <header><h2 id="ce-janela-titulo">{titulo}</h2><button onClick={fechar}>Fechar</button></header>{children}
  </dialog>;
}

export function Agenda({ tipo, itens, ano, disciplinas, hoje, salvar, ocupado }) {
  const [virado, virar] = useState(null);
  const cartao = tipo === 'cartao';
  async function criar(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const dados = Object.fromEntries(new FormData(form));
    if (await salvar(() => supabase.from('estudos_agenda').insert({...dados, ano, tipo}))) form.reset();
  }
  return <>
    <form onSubmit={criar} className="ce-form">
      <label>{cartao ? 'Pergunta' : tipo === 'meta' ? 'Nova meta' : 'Nova tarefa'}<input required name="titulo" maxLength={160} /></label>
      {cartao && <label>Resposta<textarea required maxLength={2000} name="resposta" /></label>}
      <label>Disciplina<select name="disciplina">{disciplinas.map(d => <option key={d}>{d}</option>)}</select></label>
      <label>{cartao ? 'Primeira revisão' : 'Data'}<input type="date" name="data" required defaultValue={hoje} /></label>
      <button disabled={ocupado}>Adicionar</button>
    </form>
    <ul className="ce-registros">{itens.map(item => <li key={item.id}>
      <strong>{item.titulo}</strong><small>{item.disciplina} · {item.data.split('-').reverse().join('/')}</small>
      {cartao ? <>
        <button onClick={() => virar(virado === item.id ? null : item.id)}>{virado === item.id ? 'Ocultar resposta' : 'Virar cartão'}</button>
        {virado === item.id && <div className="ce-verso"><p>{item.resposta}</p>
          {item.data <= hoje && [1,3,7].map((valor,i) => <button key={valor} disabled={ocupado} onClick={async () => {
            if(await salvar(() => supabase.rpc('estudos_revisar',{p_id:item.id,p_nivel:valor,p_revisoes:item.revisoes}))) virar(null);
          }}>{['Difícil','Médio','Fácil'][i]}</button>)}</div>}
      </> : <label><input type="checkbox" checked={item.concluido} disabled={ocupado} onChange={() => salvar(() =>
        supabase.from('estudos_agenda').update({concluido:!item.concluido}).eq('id',item.id).select('id').single())} /> Concluída</label>}
      <button disabled={ocupado} onClick={() => salvar(() => supabase.from('estudos_agenda').delete().eq('id',item.id).select('id').single())}>Excluir</button>
    </li>)}</ul>
  </>;
}

export function Biblioteca({ aluno, ano, disciplinas, admin, salvar, ocupado, versao, acervo }) {
  const [pagina, paginar] = useState(0);
  const [moderacao, moderar] = useState(false);
  const envios = useSupabaseQuery(() => {
    const base = supabase.from('estudos_contribuicoes').select('id,titulo,disciplina,ano,url,estado');
    return (admin && moderacao ? base.eq('estado','Aguardando moderação') : base.eq('autor',aluno))
      .order('criado_em',{ascending:false}).order('id').range(pagina*8,pagina*8+8);
  },[aluno,admin,moderacao,pagina,versao]);
  return <>
    <button onClick={acervo}>Consultar materiais do acervo</button>
    <h3>Compartilhar material por link</h3>
    <form className="ce-form" onSubmit={async e => {
      e.preventDefault(); const form=e.currentTarget;
      const dados=Object.fromEntries(new FormData(form));
      if(await salvar(() => supabase.from('estudos_contribuicoes').insert({...dados,autorizado:true,ano}))) form.reset();
    }}>
      <label>Título<input required minLength={2} maxLength={160} name="titulo" /></label>
      <label>Assunto<input required minLength={2} maxLength={100} name="assunto" /></label>
      <label>Disciplina<select name="disciplina">{disciplinas.map(d => <option key={d}>{d}</option>)}</select></label>
      <label>Trimestre<select name="trimestre">{[1,2,3].map(n => <option key={n}>{n}</option>)}</select></label>
      <label>Link HTTPS<input type="url" required pattern="https://.+" maxLength={1500} name="url" /></label>
      <label><input type="checkbox" required /> Sou autor ou tenho autorização para compartilhar.</label>
      <button disabled={ocupado}>Enviar para moderação</button>
    </form>
    <h3>{moderacao ? 'Fila de moderação' : 'Meus envios'}</h3>
    {admin && <button onClick={() => {moderar(!moderacao); paginar(0);}}>{moderacao ? 'Ver meus envios' : 'Moderar contribuições'}</button>}
    {envios.loading ? <p role="status">Carregando…</p> : envios.error ? <p role="alert">Falha ao consultar os envios.</p> : <>
      {!envios.data.length && <p>Nenhum envio nesta página.</p>}
      <ul className="ce-registros">{envios.data.slice(0,8).map(i => <li key={i.id}><a href={i.url} target="_blank" rel="noopener noreferrer">{i.titulo}</a><small>{i.estado} · {i.disciplina}</small>
        {moderacao && [true,false].map(sim => <button disabled={ocupado} key={String(sim)} onClick={() => salvar(() => supabase.rpc('estudos_moderar_link',{p_id:i.id,p_aprovar:sim}))}>{sim ? 'Aprovar' : 'Reprovar'}</button>)}</li>)}</ul>
      {pagina>0 && <button onClick={() => paginar(pagina-1)}>Anterior</button>}
      {envios.data.length>8 && <button onClick={() => paginar(pagina+1)}>Próxima</button>}
    </>}
  </>;
}

export function Foco() {
  const [duracao, configurar] = useState(25);
  const [pausa, configurarPausa] = useState(5);
  const [fase, alternar] = useState('Estudo');
  const [restante, contar] = useState(1500);
  const [fim, iniciar] = useState(null);
  const audio = useRef(null);
  const [som, definirSom] = useState(true);
  const [aviso, avisar] = useState('');
  useEffect(() => () => { audio.current?.close().catch(() => {}); }, []);
  function prepararSom() {
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return;
    try {
      audio.current ??= new Contexto();
      audio.current.resume().catch(() => {});
    } catch { /* O aviso visual continua disponível. */ }
  }
  useEffect(() => {
    if (!fim) return;
    const timer=setInterval(() => {
      const segundos=Math.max(0,Math.ceil((fim-Date.now())/1000));
      contar(segundos);
      if (!segundos) {
        clearInterval(timer);
        avisar(fase === 'Estudo' ? 'Estudo concluído. Hora de descansar.' : 'Pausa concluída. Você pode voltar a estudar.');
        if (som && audio.current?.state === 'running') {
          const ctx = audio.current;
          for (const [i, tom] of [523.25, 659.25].entries()) {
            const nota = ctx.createOscillator();
            const volume = ctx.createGain();
            const inicio = ctx.currentTime + i * 0.24;
            nota.frequency.value = tom;
            volume.gain.setValueAtTime(0.0001, inicio);
            volume.gain.exponentialRampToValueAtTime(0.055, inicio + 0.04);
            volume.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.46);
            nota.connect(volume).connect(ctx.destination);
            nota.onended = () => { nota.disconnect(); volume.disconnect(); };
            nota.start(inicio);
            nota.stop(inicio + 0.48);
          }
        }
        iniciar(null); alternar(fase === 'Estudo' ? 'Pausa' : 'Estudo'); contar(60*(fase === 'Estudo' ? pausa : duracao));}
    },250);
    return () => clearInterval(timer);
  }, [fim,fase,duracao,pausa,som]);
  return <div className="ce-foco"><p>O temporizador fica ativo enquanto esta janela estiver aberta.</p>
    <div className="ce-form">{[['Estudo',duracao,configurar],['Pausa',pausa,configurarPausa]].map(([tipo,n,set]) =>
      <label key={tipo}>{tipo} em minutos<input disabled={Boolean(fim)} type="number" min="1" max="120" value={n} onChange={e => {
        const valor=Math.max(1,Math.min(120,Number(e.target.value))); set(valor); if(tipo===fase) contar(valor*60);
      }}/></label>)}</div>
    <strong role="timer">{String(Math.floor(restante/60)).padStart(2,'0')}:{String(restante%60).padStart(2,'0')}</strong>
    <label><input type="checkbox" checked={som} onChange={e => { definirSom(e.target.checked); if (e.target.checked) prepararSom(); }} /> Som suave ao terminar</label><p role="status">{aviso}</p>
    <button onClick={() => { avisar(''); if (!fim && som) prepararSom(); iniciar(fim ? null : Date.now()+restante*1000); }}>{fim ? 'Pausar' : 'Iniciar'} · {fase}</button>
    <button onClick={() => {iniciar(null); alternar('Estudo'); contar(duracao*60);}}>Reiniciar</button>
  </div>;
}

