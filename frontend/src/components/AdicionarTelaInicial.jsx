import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import '../styles/instalacao-conecta.css';

const Contexto = createContext(null);
const CHAVE = 'gea-convite-instalacao-ate';
const celular = () => window.matchMedia('(max-width: 767px)').matches;
const emApp = () => navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
const ios = () => /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function foiAdiado() {
  try { return Number(localStorage.getItem(CHAVE)) > Date.now(); } catch { return false; }
}
export function InstalacaoProvider({ children }) {
  const convite = useRef(null);
  const [instalado, setInstalado] = useState(emApp);
  const [mobile, setMobile] = useState(celular);
  const [adiado, setAdiado] = useState(foiAdiado);
  const [nativo, setNativo] = useState(false);
  function adiar() {
    setAdiado(true);
    try { localStorage.setItem(CHAVE, String(Date.now() + 7 * 86400000)); } catch { /* só nesta visita */ }
  }
  useEffect(() => {
    const largura = window.matchMedia('(max-width: 767px)');
    const modo = window.matchMedia('(display-mode: standalone)');
    function atualizarLargura() { setMobile(celular()); }
    function atualizarModo() { setInstalado(emApp()); }
    function guardar(evento) { evento.preventDefault(); convite.current = evento; setNativo(true); }
    function concluir() { convite.current = null; setNativo(false); setInstalado(true); adiar(); }
    window.addEventListener('beforeinstallprompt', guardar);
    window.addEventListener('appinstalled', concluir);
    largura.addEventListener?.('change', atualizarLargura);
    modo.addEventListener?.('change', atualizarModo);
    return () => {
      window.removeEventListener('beforeinstallprompt', guardar);
      window.removeEventListener('appinstalled', concluir);
      largura.removeEventListener?.('change', atualizarLargura);
      modo.removeEventListener?.('change', atualizarModo);
    };
  }, []);
  async function instalar() {
    const evento = convite.current;
    if (!evento) return false;
    convite.current = null; setNativo(false);
    try {
      const resultado = await evento.prompt();
      const escolha = resultado?.outcome ?? (await evento.userChoice)?.outcome;
      if (escolha === 'accepted') { setInstalado(true); adiar(); }
      else if (escolha === 'dismissed') adiar();
      return true;
    } catch { return false; }
  }
  return <Contexto.Provider value={{ instalado, mobile, adiado, nativo, adiar, instalar, iphone: ios() }}>{children}</Contexto.Provider>;
}
function Ajuda({ iphone }) {
  return iphone ? <p>No Safari, toque em Compartilhar, escolha <strong>Adicionar à Tela de Início</strong> e confirme em Adicionar. Se aparecer “Abrir como app”, mantenha essa opção ativada.</p>
    : <p>Abra o menu do navegador (⋮), escolha <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong> e confirme. Se estiver dentro de outro app, abra o link no navegador do celular.</p>;
}
export function AvisoInstalacao() {
  const { instalado, mobile, adiado, nativo, adiar, instalar, iphone } = useContext(Contexto);
  const [ajuda, setAjuda] = useState(false);
  if (instalado || !mobile || adiado) return null;
  async function solicitar() { if (!await instalar()) setAjuda(v => !v); }
  return <aside className="conecta-install-banner" aria-label="Instalar Conecta GEA">
    <div className="conecta-install-intro">
      <img src="/conecta-icon-192.png" width="52" height="52" alt="" />
      <div><strong>Conecta GEA no seu celular</strong><p>Quer adicionar o Conecta à sua tela inicial?</p></div>
      <button type="button" className="conecta-install-close" aria-label="Fechar aviso de instalação" onClick={adiar}><X size={19} aria-hidden="true" /></button>
    </div>
    <div className="conecta-install-actions">
      <button type="button" className="conecta-install-primary" aria-expanded={ajuda} aria-controls="conecta-install-help" onClick={solicitar}><Download size={18} aria-hidden="true" />{nativo ? 'Instalar agora' : 'Adicionar à tela inicial'}</button>
      <button type="button" className="conecta-install-later" onClick={adiar}>Agora não</button>
    </div>
    <div id="conecta-install-help" className="conecta-install-help" hidden={!ajuda} role="status"><Ajuda iphone={iphone}/></div>
  </aside>;
}
export default function AdicionarTelaInicial({ menuAberto }) {
  const { instalado, instalar, iphone } = useContext(Contexto);
  const [mostrarAjuda, setMostrarAjuda] = useState(false);
  useEffect(() => { if (!menuAberto) setMostrarAjuda(false); }, [menuAberto]);
  async function adicionar() { if (!await instalar()) setMostrarAjuda(v => !v); }
  if (instalado) return null;
  return <>
    <button type="button" className="nav-link nav-button" onClick={adicionar} aria-controls="ajuda-tela-inicial" aria-expanded={mostrarAjuda}>
      <img className="conecta-install-menu-icon" src="/conecta-icon-192.png" width="20" height="20" alt="" /> Adicionar à tela inicial
    </button>
    <div id="ajuda-tela-inicial" hidden={!mostrarAjuda}><div className="muted" role="status"><Ajuda iphone={iphone}/></div></div>
  </>;
}
