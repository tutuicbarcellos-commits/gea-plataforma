import { useState } from 'react';

export default function Fracoes() {
  const [total, setTotal] = useState(4);
  const [partes, setPartes] = useState(1);
  const [modo, escolher] = useState('Explorar');
  return <fieldset className="est-fracoes">
    <legend>Laboratório de frações</legend>
    <label>Forma de estudar<select value={modo} onChange={e => escolher(e.target.value)}>
      {['Explorar','Passo a passo','Revisar'].map(m => <option key={m}>{m}</option>)}</select></label>
    {modo === 'Passo a passo' && <ol><li>Divida um inteiro em partes de mesmo tamanho. O denominador indica quantas partes iguais formam o inteiro.</li>
      <li>Pinte algumas partes. O numerador conta as partes pintadas.</li><li>Divida o numerador pelo denominador. Multiplique por 100 para obter a porcentagem.</li></ol>}
    {modo === 'Revisar' && <details><summary>Como interpretar a fração atual?</summary><p>O inteiro tem {total} partes iguais e {partes} estão pintadas. A fração é {partes}/{total}.</p></details>}
    <label>Partes iguais do inteiro
      <select value={total} onChange={event => {
        const proximo = Number(event.target.value);
        setTotal(proximo);
        setPartes(Math.min(partes, proximo));
      }}>
        {Array.from({ length: 12 }, (_, i) => <option key={i}>{i + 1}</option>)}
      </select>
    </label>
    <label>Partes pintadas
      <input type="range" min="0" max={total} value={partes} onChange={event => setPartes(Number(event.target.value))} />
    </label>
    <div className="est-barra" aria-hidden="true">{Array.from({ length: total }, (_, i) =>
      <span key={i} className={i < partes ? 'pintada' : ''} />)}</div>
    <output aria-live="polite">{partes} de {total} partes · {partes}/{total} · {new Intl.NumberFormat('pt-BR', {
      style: 'percent', maximumFractionDigits: 2,
    }).format(partes / total)}</output>
  </fieldset>;
}

