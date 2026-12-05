import { useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { supabase } from '../lib/supabase.js';

import Dashboard from '../components/estudos/Dashboard.jsx';

const anos = [6, 7, 8, 9, 10, 11, 12];
const rotulo = ano => ano <= 9 ? ano + 'º ano' : (ano - 9) + 'ª série do Ensino Médio';

function Painel({ aluno, nome, admin }) {
  const [ano, setAno] = useState(null);
  const [escolha, setEscolha] = useState('');
  const [edicao, setEdicao] = useState(false);
  const [grade, setGrade] = useState([]);
  const [estado, setEstado] = useState('carregando');
  const [tentativa, tentar] = useState(0);
  const [erro, setErro] = useState('');
  useEffect(() => {
    let ativo = true;
    async function carregar() {
      try {
        const [perfil, curriculo] = await Promise.all([
          supabase.from('estudos_perfis').select('ano').eq('aluno', aluno).maybeSingle(),
          supabase.from('estudos_curriculo').select('ano,disciplina').order('disciplina'),
        ]);
        if (perfil.error || curriculo.error) throw Error();
        if (!ativo) return;
        setGrade(curriculo.data);
        setAno(perfil.data?.ano);
        setEstado('pronto');
      } catch {
        if (ativo) setEstado('erro');
      }
    }
    carregar();
    return () => { ativo = false; };
  }, [aluno, tentativa]);

  async function salvar(event) {
    event.preventDefault();
    setEstado('salvando');
    setErro('');
    try {
      const novo = Number(escolha);
      const { error } = await supabase.from('estudos_perfis').upsert({ aluno, ano: novo });
      if (error) throw error;
      setAno(novo);
      setEdicao(false);
    } catch {
      setErro('Não foi possível salvar seu ano. Tente novamente.');
    } finally {
      setEstado('pronto');
    }
  }

  if (ano && !edicao && estado === 'pronto') return <Dashboard aluno={aluno} ano={ano} nome={nome} admin={admin} grade={grade} rotulo={rotulo}
    editar={() => {setEscolha(String(ano)); setEdicao(true);}} />;
  return <div className="container">
    <h1>Central de Estudos</h1>
    {estado === 'carregando' ? <p role="status">Carregando seu espaço de estudos…</p> :
      estado === 'erro' ? <section><p role="alert">Não foi possível carregar sua grade.</p><button onClick={() => {setEstado('carregando'); tentar(tentativa + 1);}}>Tentar novamente</button></section> :
      <section className="card">
        <h2>Olá, {nome || 'estudante'}</h2>
        {!ano || edicao ? <form onSubmit={salvar}>
          <label>Em qual ano você estuda? <select required value={escolha} onChange={e => setEscolha(e.target.value)}>
            <option value="">Selecione seu ano</option>{anos.map(n => <option key={n} value={n}>{rotulo(n)}</option>)}
          </select></label>
          <button disabled={estado === 'salvando'}>Confirmar ano escolar</button>
          {ano && <button type="button" disabled={estado === 'salvando'} onClick={() => setEdicao(false)}>Cancelar</button>}
          {erro && <p role="alert">{erro}</p>}
        </form> : <>
          <p>Seu ano escolar é {rotulo(ano)}. <button onClick={() => {setEscolha(String(ano)); setEdicao(true);}}>Alterar ano</button></p>

        </>}
      </section>}
  </div>;
}

export default function EstudosPage() {
  usePageMeta({ titulo: 'Central de Estudos', privada: true });
  const { search } = useLocation();
  const { session, perfil, eAdministrador } = useAuth();
  return <Painel key={session.user.id + search} aluno={session.user.id} nome={perfil?.nome} admin={eAdministrador} />;
}



