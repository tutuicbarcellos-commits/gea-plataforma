import { useEffect, useState } from 'react';

// Consultas compostas também podem devolver uma Promise, sem abortSignal().
export function comCancelamento(consulta, sinal) {
  return typeof consulta.abortSignal === 'function' ? consulta.abortSignal(sinal) : consulta;
}

export function useSupabaseQuery(queryFn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  useEffect(() => {
    const controle = new AbortController();
    const sinal = controle.signal;
    setState((prev) => ({ ...prev, loading: true, error: null }));

    async function carregar() {
      try {
        const { data, error } = await comCancelamento(queryFn(sinal), sinal);
        if (!sinal.aborted) setState({ data: data ?? [], error: error ?? null, loading: false });
      } catch (error) {
        if (!sinal.aborted) setState({ data: [], error, loading: false });
      }
    }

    void carregar();
    return () => controle.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
