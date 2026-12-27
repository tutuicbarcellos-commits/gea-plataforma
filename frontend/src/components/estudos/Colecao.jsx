import {useState} from 'react'
import {supabase} from '../../lib/supabase.js'

export function lerCartoes(texto){
  const linhas=texto.trim().split(/\r?\n/).filter(x=>x.trim())
  if(!linhas.length || linhas.length>20) throw Error('Inclua de 1 a 20 cartões.')
  return linhas.map(linha=>{
    const [titulo,resposta,extra]=linha.split('::').map(x=>x.trim())
    if(!titulo || titulo.length>160 || !resposta || resposta.length>2000 || extra!==undefined)
      throw Error('Use uma linha por cartão com pergunta (até 160 caracteres) e resposta (até 2.000), separadas por ::')
    return {titulo,resposta}
  })
}
export default function Colecao({item,publico,salvar,ocupado}){
  const [atual,mudar]=useState(0),[salvo,registrar]=useState(false)
  let cards
  try{cards=lerCartoes(item.resumo)}catch{return <p>Coleção inválida. Consulte o texto original.</p>}
  const i=atual%cards.length
  return <section>
    <strong>Cartão {i+1} de {cards.length}</strong>
    <p>{cards[i].titulo}</p>
    <details key={i}><summary>Revelar resposta</summary>{cards[i].resposta}</details>
    {cards.length>1&&<button onClick={()=>mudar(i+1)}>Próximo cartão</button>}
    {publico&&<button disabled={ocupado||salvo} onClick={async()=>{
      const dados=cards.map(c=>({...c,disciplina:item.disciplina,ano:item.ano,tipo:'cartao'}))
      if(await salvar(()=>supabase.from('estudos_agenda').insert(dados)))registrar(true)
    }}>{salvo?'Cartões salvos':'Copiar para minhas revisões'}</button>}
  </section>
}
