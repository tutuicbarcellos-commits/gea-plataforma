import { useState } from 'react';

export default function Fracoes() {
  const [total, setTotal] = useState(4);
  const [partes, setPartes] = useState(1);
  return <fieldset className="est-fracoes">
    <legend>Laboratório de frações</legend>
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
