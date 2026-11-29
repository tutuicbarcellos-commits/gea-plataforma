import { Link } from 'react-router-dom';
import { MessagesSquare, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { useSupabaseQuery } from '../hooks/useSupabaseQuery.js';
import { usePageMeta } from '../hooks/usePageMeta.js';

import { SkeletonLines } from '../components/Skeleton.jsx';
import FormularioSugestao from '../components/FormularioSugestao.jsx';

export function ApresentacaoPage() {
  usePageMeta({ titulo: 'Sobre o GEA', descricao: 'Apresentação do Grêmio Estudantil e da Chapa Connecta.' });
  const { data, loading, error } = useSupabaseQuery(() => supabase.from('apresentacao').select('*').eq('id', 1), []);
  const info = data?.[0];

  return (
    <div className="container">
      <h1>{info?.titulo ?? 'Sobre o GEA'}</h1>
      {loading && <SkeletonLines linhas={4} />}
      {error && <p className="feedback feedback-erro">Não foi possível carregar a apresentação.</p>}
      <article className="card article-body">
        <h2>O que é um grêmio estudantil?</h2>
        <p>O grêmio estudantil é um grupo de alunos que representa os colegas na escola. Seu papel é ouvir as turmas, levar suas ideias e preocupações à coordenação e organizar projetos que façam diferença no dia a dia de quem estuda ali.</p>
        <h2>Como a Chapa Conecta quer representar você?</h2>
        <p>Em 2027, queremos aproximar o Grêmio de todas as turmas do Marista Assunção. Pelo site do GEA, você pode enviar sugestões e acompanhar o andamento delas. No Jornal do GEA, queremos dar espaço aos projetos e às conquistas dos colegas.</p>
        <p>Nossas propostas também nascem de situações que a gente vive na escola. Está difícil estudar para uma prova? O <strong>Aluno Ajuda Aluno</strong> propõe reunir colegas para estudar juntos. Tem um assunto que a turma precisa conversar? A campanha <strong>Faz Bem</strong> propõe rodas de conversa sobre respeito e empatia. E, com a <strong>Semana das Culturas</strong> e a <strong>Copa GEA</strong>, queremos que cada turma encontre seu jeito de participar, seja no palco, na quadra ou na torcida.</p>
      </article>
      {info?.texto && <article className="card article-body">{info.texto}</article>}
    </div>
  );
}

export function ParticipacaoPage() {
  usePageMeta({ titulo: 'Central de sugestões', descricao: 'Envie sugestões e acompanhe seu andamento.' });

  return (
    <div className="container">
      <h1>Central de sugestões</h1>
      <p className="muted">Envie sugestões ao Grêmio e acompanhe o andamento de cada uma.</p>
      <div className="grid-two section-gap">
        <section className="card">
          <MessagesSquare size={22} aria-hidden="true" className="section-icon" />
          <h2>Como participar</h2>
          <p>
            Entre com sua conta de estudante para enviar uma sugestão. Somente você e a administração do Grêmio podem ler a mensagem.
          </p>
          <div className="participacao-links">
            <Link className="text-link" to="/privacidade">Como seus dados são usados</Link>
          </div>
        </section>
        <FormularioSugestao />
      </div>
    </div>
  );
}

export function PrivacidadePage() {
  usePageMeta({ titulo: 'Política de privacidade', descricao: 'Como o GEA coleta, usa e protege os dados de estudantes e visitantes.' });

  return (
    <div className="container article-wrapper">
      <h1>Política de privacidade</h1>
      <article className="card article-body">
        <ShieldCheck size={22} aria-hidden="true" className="section-icon" />
        <h2>Quais dados coletamos</h2>
        <p>
          Para criar uma conta de estudante, coletamos nome, e-mail e senha. A senha é armazenada de forma protegida pelo
          serviço de autenticação e não é exibida a ninguém, nem à administração.
        </p>
        <p>
          Ao enviar uma sugestão, vinculamos a mensagem ao identificador da conta para mostrar seu andamento e aplicar a cota mensal. O contador usa um registro separado da mensagem.
        </p>
        <h2>Para que usamos os dados</h2>
        <p>
          Os dados servem exclusivamente para dar acesso à área do estudante, permitir a administração do conteúdo
          do Grêmio e responder às dúvidas e sugestões recebidas.
        </p>
        <h2>Rastreamento e publicidade</h2>
        <p>
          Não utilizamos ferramentas de rastreamento de terceiros nem publicidade. Não compartilhamos dados com
          empresas de marketing.
        </p>
        <h2>Armazenamento no navegador</h2>
        <p>
          O site guarda no seu navegador apenas o necessário para manter a sessão de login e para lembrar que o aviso
          de privacidade já foi visto.
        </p>
        <h2>Estudantes menores de idade</h2>
        <p>
          O site é destinado à comunidade escolar. Dados de estudantes menores de idade são tratados com o mesmo
          cuidado, coletando somente o necessário.
        </p>
        <h2>Seus direitos</h2>
        <p>
          Você pode pedir a correção ou a exclusão dos seus dados pelos canais de contato da coordenação.
        </p>
        <h2>Responsável pelos dados</h2>
        <p>
          Os dados de identificação do responsável pelo tratamento serão publicados pela administração do colégio
          antes da divulgação oficial deste site.
        </p>
      </article>
    </div>
  );
}
