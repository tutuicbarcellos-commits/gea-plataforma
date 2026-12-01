import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [sessaoPronta, setSessaoPronta] = useState(false);
  const [consulta, setConsulta] = useState(null);
  const userId = session?.user?.id;
  const perfilAtual = consulta?.userId === userId ? consulta : null;

  useEffect(() => {
    let ativo = true;
    let recebeuEvento = false;
    const atualizarSessao = (novaSessao) => {
      setSession(novaSessao);
      setSessaoPronta(true);
    };
    supabase.auth.getSession().then(({ data }) => {
      if (ativo && !recebeuEvento) atualizarSessao(data.session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
      recebeuEvento = true;
      if (ativo) atualizarSessao(novaSessao);
    });
    return () => {
      ativo = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!userId) {
      setConsulta(null);
      return undefined;
    }
    let ativo = true;
    supabase.from('perfis').select('id, nome, papel').eq('id', userId).maybeSingle().then(({ data, error }) => {
      if (ativo) {
        setConsulta({
          userId,
          perfil: data ?? null,
          erro: error ? [error.code, error.message].filter(Boolean).join(' ') : null,
        });
      }
    });
    return () => { ativo = false; };
  }, [userId]);

  const perfil = perfilAtual?.perfil ?? null;
  const value = {
    session,
    perfil,
    erroPerfil: perfilAtual?.erro ?? null,
    carregando: !sessaoPronta || Boolean(userId && !perfilAtual),
    usuarioLogado: Boolean(session),
    eAdministrador: perfil?.papel === 'administrador',
    entrar: (email, senha, captchaToken) => supabase.auth.signInWithPassword({ email, password: senha, options: { captchaToken } }),
    cadastrar: (email, senha, nome, captchaToken) =>
      supabase.auth.signUp({ email, password: senha, options: { captchaToken, data: { nome } } }),
    sair: () => supabase.auth.signOut(),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return contexto;
}
