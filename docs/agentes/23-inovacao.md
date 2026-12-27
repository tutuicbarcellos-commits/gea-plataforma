# Agente 23 — Inovação e pesquisa técnica

Escopo: avaliar formas de enriquecer a busca escolar sem IA, Wikipédia, cobrança, scraping ou mudança visual; sem contratar serviços nem copiar conteúdo externo.

## Alternativas e prioridade

| Prioridade | Fonte | Implementação indicada | Limites |
|---|---|---|---|
| P0 | Catálogo autoral + contribuições moderadas | Continuar indexação lexical por assunto, sinônimos, grau e disciplina; resultados internos primeiro. Proposta de importação de metadados em CSV/JSON com autor, ano, assunto, URL, data de revisão, licença e status. | Não confundir título correspondente com verificação pedagógica; contribuições só após moderação e autorização de uso. |
| P0 | Portais existentes (OBMEP, Khan Academy, IBGE Educa, MEC, Toda Matéria) | Conservar `FontesEstudo.jsx` como fallback de navegação para os índices, sem copiar artigos e sem enviar o termo automaticamente. | São sugestões de fontes, não resultados específicos confirmados. Acessibilidade, links e conteúdo precisam de revisão. |
| P1 | EduCAPES / repositórios institucionais | Curadoria de links de objetos educacionais abertos individualmente revisados. Referenciar a ficha da obra, não o PDF bruto, e registrar título, autor, fonte e licença por item. | Acesso público não é autorização geral para republicar ou adaptar. Licenças individuais variam; não presume API ou cota. |
| P1 | Serviços de dados do IBGE | Avaliar consultas temáticas a agregados e localidades para exercícios de geografia e estatística com dados oficiais; construir atividades próprias a partir de dados permitidos. | Não é mecanismo geral de pesquisa de textos; documentação e limites reais precisam de validação antes de integração. |
| P2 | PhET | Apontar para o catálogo de simulações de física, química e matemática, mediante revisão pedagógica. Adiar incorporação. | Licenciamento atual das simulações regulares HTML informa CC BY-NC 4.0 e condições adicionais. Verificar autorização e natureza institucional do uso antes de redistribuir/embutir; não presume gratuidade irrestrita. |

## Critérios de adoção

1. Busca retorna título, instituição e link revisado quando houver correspondência real; fallback diz claramente que apresenta um índice. Resultado vazio não fabrica resumos ou referências.
2. Curador registra proveniência, permissão/licença, disciplina, faixa escolar, data de checagem e aprovação antes da publicação; filtros e revisão excluem Wikipédia e suas fontes derivadas.
3. Sem extração automatizada de HTML ou artigos protegidos, cópia de provas sem autorização ou encaminhamento de termos com dados pessoais. Links externos acionados pelo estudante, com proteção de referenciador. Se houver API futura, usar chave exclusivamente no servidor, teto, cache, timeout, logs sem dados pessoais e fallback; não habilitar faturamento.
4. Propõe-se testar 100 termos sintéticos em 15 disciplinas, verificar relevância humana, validade de links e resultados vazios. A cobertura real precisa ser medida separadamente do catálogo e fixtures.
5. Nenhuma integração nova nesta rodada: o catálogo e portais existentes já oferecem um caminho funcional, com menor custo e risco. Pesquisa de videoaulas conserva YouTube Data API e seus limites documentados em `docs/PESQUISA_VIDEOAULAS.md`; visualizações são popularidade, não qualidade.

## Referências de pesquisa

- EduCAPES, Guia de Bolso de REA, orientações de atribuição e licenças: https://educapes.capes.gov.br/bitstream/capes/564609/3/Guia%20de%20bolso%20REA_vf_tela.pdf
- PhET, Licensing Information (licença e condições de uso): https://phet.colorado.edu/en/licensing
- Documentação de agregados IBGE: https://servicodados.ibge.gov.br/api/docs/agregados?versao=3 (referência localizada; acesso direto não funcionou nesta avaliação, portanto não validei contrato nem cota).

Sem dados de alunos reais, custos novos, chamadas a APIs educacionais, alterações de código, produção ou design.
