import { useEffect, useRef, useState } from 'react';
import { Smartphone } from 'lucide-react';

export default function AdicionarTelaInicial({ menuAberto }) {
  const convite = useRef(null);
  const [instalado, setInstalado] = useState(() =>
    window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches);
  const [mostrarAjuda, setMostrarAjuda] = useState(false);

  useEffect(() => {
    function guardarConvite(evento) {
      evento.preventDefault();
      convite.current = evento;
      setMostrarAjuda(false);
    }
    function concluir() {
      convite.current = null;
      setInstalado(true);
    }
    window.addEventListener('beforeinstallprompt', guardarConvite);
    window.addEventListener('appinstalled', concluir);
    return () => {
      window.removeEventListener('beforeinstallprompt', guardarConvite);
      window.removeEventListener('appinstalled', concluir);
    };
  }, []);

  useEffect(() => {
    if (!menuAberto) setMostrarAjuda(false);
  }, [menuAberto]);

  async function adicionar() {
    const evento = convite.current;
    if (!evento) {
      setMostrarAjuda((aberta) => !aberta);
      return;
    }
    convite.current = null;
    try {
      await evento.prompt();
    } catch {
      setMostrarAjuda(true);
    }
  }

  if (instalado) return null;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return (
    <>
      <button type="button" className="nav-link nav-button" onClick={adicionar}
        aria-controls="ajuda-tela-inicial" aria-expanded={mostrarAjuda}>
        <Smartphone size={18} aria-hidden="true" /> Adicionar à tela inicial
      </button>
      <div id="ajuda-tela-inicial" hidden={!mostrarAjuda}>
        <p className="muted" role="status">
          {ios
            ? 'No Safari, toque em Compartilhar, escolha Adicionar à Tela de Início e confirme em Adicionar.'
            : 'Abra o menu do navegador e procure Adicionar à tela inicial ou Instalar aplicativo. Se abriu o link dentro de outro app, abra o site no navegador do celular.'}
        </p>
      </div>
    </>
  );
}
