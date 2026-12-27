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
          {item.data <= hoje && [0,1,3,7].map((valor,i) => <button key={valor} disabled={ocupado} onClick={async () => {
            if(await salvar(() => supabase.rpc('estudos_revisar',{p_id:item.id,p_nivel:valor,p_revisoes:item.revisoes}))) virar(null);
          }}>{['Errei','Difícil','Bom','Fácil'][i]}</button>)}</div>}
      </> : <label><input type="checkbox" checked={item.concluido} disabled={ocupado} onChange={() => salvar(() =>
        supabase.from('estudos_agenda').update({concluido:!item.concluido}).eq('id',item.id).select('id').single())} /> Concluída</label>}
      {(!cartao || virado===item.id) && <details><summary>Editar e reagendar</summary>
        <form className="ce-form" onSubmit={async e=>{
          e.preventDefault();
          const form=e.currentTarget;
          const dados=Object.fromEntries(new FormData(form));
          if(await salvar(()=>supabase.from('estudos_agenda').update(dados).eq('id',item.id).select('id').single())) form.closest('details').open=false;
        }}>
          <label>Título<input name="titulo" required maxLength={160} defaultValue={item.titulo}/></label>
          {cartao && <label>Resposta<textarea required name="resposta" maxLength={2000} defaultValue={item.resposta}/></label>}
          <label>Data<input type="date" name="data" required defaultValue={item.data}/></label>
          <button disabled={ocupado}>Salvar alterações</button>
        </form>
      </details>}
      <button disabled={ocupado} onClick={() => salvar(() => supabase.from('estudos_agenda').delete().eq('id',item.id).select('id').single())}>Excluir</button>
    </li>)}</ul>
  </>;
}


const focoKey = 'gea.foco.v1';
function lerRelogio() {
  try {
    const d=JSON.parse(sessionStorage.getItem(focoKey));
    if (d && ['Estudo','Pausa','Pausa longa'].includes(d.fase) &&
      [d.duracao,d.pausa,d.longa].every(v=>Number.isInteger(v)&&v>=1&&v<=120) &&
      Number.isInteger(d.restante) && d.restante>=0 && d.restante<=7200 &&
      (d.fim===null || Number.isSafeInteger(d.fim))) return d;
  } catch { /* armazenamento indisponível */ }
  return {duracao:25,pausa:5,longa:15,fase:'Estudo',restante:1500,fim:null};
}
export function Foco() {
  const [inicial]=useState(lerRelogio);
  const [duracao, configurar] = useState(inicial.duracao);
  const [pausa, configurarPausa] = useState(inicial.pausa);
  const [longa, configurarLonga] = useState(inicial.longa);
  const [fase, alternar] = useState(inicial.fase);
  const [restante, contar] = useState(()=>inicial.fim ? Math.max(0,Math.ceil((inicial.fim-Date.now())/1000)) : inicial.restante);
  const [fim, iniciar] = useState(inicial.fim);
  const [som, definirSom] = useState(() => inicial.som !== false);
  useEffect(()=>{
    try {
      sessionStorage.setItem(focoKey, JSON.stringify({duracao,pausa,longa,fase,restante:fim?0:restante,fim,som}));
    } catch { /* continua em memória */ }
  },[duracao,pausa,longa,fase,fim,restante,som]);
  const audio = useRef(null);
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
  return <div className="ce-foco"><p>Reabra o modo foco nesta aba para conferir o tempo restante. O alerta toca apenas com o painel aberto.</p>
    <div className="ce-form">{[['Estudo',duracao,configurar],['Pausa',pausa,configurarPausa],['Pausa longa',longa,configurarLonga]].map(([tipo,n,set]) =>
      <label key={tipo}>{tipo} em minutos<input disabled={Boolean(fim)} type="number" min="1" max="120" value={n} onChange={e => {
        const valor=Math.max(1,Math.min(120,Math.round(Number(e.target.value)))); set(valor); if(tipo===fase) contar(valor*60);
      }}/></label>)}</div>
    <div>{[['Estudo',duracao],['Pausa',pausa],['Pausa longa',longa]].map(([nome,tempo])=>
      <button key={nome} disabled={Boolean(fim)} aria-pressed={nome===fase} onClick={()=>{alternar(nome); contar(tempo*60); avisar('');}}>{nome}</button>)}</div>
    <strong role="timer">{String(Math.floor(restante/60)).padStart(2,'0')}:{String(restante%60).padStart(2,'0')}</strong>
    <label><input type="checkbox" checked={som} onChange={e => { definirSom(e.target.checked); if (e.target.checked) prepararSom(); }} /> Som suave ao terminar</label><p role="status">{aviso}</p>
    <button onClick={() => { avisar(''); if (!fim && som) prepararSom(); if(fim) contar(Math.max(1,Math.ceil((fim-Date.now())/1000))); iniciar(fim ? null : Date.now()+restante*1000); }}>{fim ? 'Pausar' : 'Iniciar'} · {fase}</button>
    <button onClick={() => {iniciar(null); alternar('Estudo'); contar(duracao*60);}}>Reiniciar</button>
    <button onClick={()=>{iniciar(null); alternar('Estudo'); contar(duracao*60); avisar('Sessão encerrada.');}}>Encerrar sessão</button>
  </div>;
}

