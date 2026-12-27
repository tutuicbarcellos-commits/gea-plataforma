import {useState} from 'react'
import {supabase} from '../../lib/supabase.js'
import {useSupabaseQuery} from '../../hooks/useSupabaseQuery.js'

export default function Canais(){
  const [v,recarregar]=useState(0)
  const [status,msg]=useState('')
  const r=useSupabaseQuery(()=>supabase.from('gea_canais').select('*').order('nome'),[v])
  async function salvar(pedido,form){
    const {error}=await pedido
    if(error){msg(error.code==='23505'?'Canal já cadastrado.':'Falha ao atualizar os canais.');return}
    form?.reset()
    recarregar(x=>x+1)
    msg('Curadoria atualizada. O cache de buscas existentes pode levar até uma hora para expirar.')
  }
  return <details><summary>Curadoria de videoaulas</summary>
    <p>Os canais cadastrados recebem prioridade entre os resultados compatíveis.</p>
    <form className="ce-form" onSubmit={e=>{
      e.preventDefault()
      const form=e.currentTarget
      salvar(supabase.from('gea_canais').insert(Object.fromEntries(new FormData(form))),form)
    }}>
      <label>Nome<input required name="nome" minLength={2} maxLength={100}/></label>
      <label>ID do canal oficial (UC e mais 22 caracteres)<input required name="canal" pattern="UC[A-Za-z0-9_\-]{22}" maxLength={24}/></label>
      <button>Priorizar canal</button>
    </form>
    <p role="status">{status}</p>
    {r.loading?'Carregando…':r.error?'Não foi possível acessar a curadoria.':r.data.map(i=>
      <p key={i.canal}><a href={'https://www.youtube.com/channel/'+i.canal} target="_blank" rel="noreferrer">{i.nome}</a> <button onClick={()=>salvar(supabase.from('gea_canais').delete().eq('canal',i.canal).select().single())}>Remover prioridade</button></p>)}
  </details>
}
