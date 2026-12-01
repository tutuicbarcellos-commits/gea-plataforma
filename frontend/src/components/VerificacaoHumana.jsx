import { useEffect, useRef, useState } from 'react';

let carregamento;
function carregarTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!carregamento) {
    carregamento = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = () => resolve(window.turnstile);
      script.onerror = () => {
        script.remove();
        carregamento = undefined;
        reject(new Error('Falha ao carregar a verificação.'));
      };
      document.head.appendChild(script);
    });
  }
  return carregamento;
}

export default function VerificacaoHumana({ aoValidar, chave }) {
  const alvo = useRef(null);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    let ativo = true;
    let id;
    setErro(false);
    carregarTurnstile().then(api => {
      if (!ativo) return;
      id = api.render(alvo.current, {
        sitekey: chave,
        size: 'flexible',
        callback: token => { if (ativo) aoValidar(token); },
        'expired-callback': () => { if (ativo) aoValidar(''); },
        'error-callback': () => {
          if (ativo) { aoValidar(''); setErro(true); }
        },
      });
    }).catch(() => { if (ativo) setErro(true); });
    return () => {
      ativo = false;
      if (id !== undefined) window.turnstile.remove(id);
    };
  }, [aoValidar, chave, tentativa]);
  return (
    <div>
      <div ref={alvo} />
      {erro && <p role="status">Verificação indisponível. <button type="button" onClick={() => setTentativa(v => v + 1)}>Tentar novamente</button></p>}
    </div>
  );
}
