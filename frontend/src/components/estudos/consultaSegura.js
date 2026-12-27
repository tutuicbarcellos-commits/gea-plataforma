// Validação local para evitar enviar identificadores óbvios a servidores ou ao histórico.
// Não detecta todos os possíveis dados pessoais: a interface também orienta o estudante.
export function contemDadoPessoal(termo = "") {
  return /[\x00-\x1f\x7f]|@|https?:|www\.|\b\d(?:[. ()+-]*\d){6,}\b/i.test(termo);
}
export function consultaSegura(termo = "") {
  return typeof termo === "string" && termo.trim().length >= 2 && termo.length <= 100 &&
    /[\p{L}\p{N}]/u.test(termo) && !contemDadoPessoal(termo);
}
