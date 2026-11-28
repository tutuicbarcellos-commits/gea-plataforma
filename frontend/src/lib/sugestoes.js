export const ESTADOS_SUGESTAO = {
  recebida: 'Recebida',
  em_analise: 'Em análise',
  aprovada: 'Aprovada',
  arquivada: 'Arquivada',
  concluida: 'Concluída',
};

export const dataSugestao = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'long',
  timeZone: 'America/Sao_Paulo',
});
