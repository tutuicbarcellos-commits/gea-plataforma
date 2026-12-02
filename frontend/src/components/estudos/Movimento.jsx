import { useState } from 'react';

const formatar = valor => new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 1}).format(valor);

export default function Movimento() {
  const [origem, setOrigem] = useState(0);
  const [velocidade, setVelocidade] = useState(2);
  const [tempo, setTempo] = useState(4);
  const posicao = origem + velocidade * tempo;
  return <fieldset className="est-fracoes">
    <legend>Posição em uma trajetória reta</legend>
    <label>Posição inicial em metros ({origem})
      <input type="range" min="-20" max="20" value={origem} onChange={e => setOrigem(Number(e.target.value))} />
    </label>
    <label>Velocidade em metros por segundo ({velocidade})
      <input type="range" min="-8" max="8" value={velocidade} onChange={e => setVelocidade(Number(e.target.value))} />
    </label>
    <label>Tempo em segundos ({formatar(tempo)})
      <input type="range" min="0" max="10" step=".5" value={tempo} onChange={e => setTempo(Number(e.target.value))} />
    </label>
    <div className="est-eixo" aria-hidden="true">
      <span style={{left: ((posicao + 100) / 2) + '%'}} />
    </div>
    <output aria-live="polite">Posição final: {origem} + ({velocidade} × {formatar(tempo)}) = {formatar(posicao)} m</output>
  </fieldset>;
}
