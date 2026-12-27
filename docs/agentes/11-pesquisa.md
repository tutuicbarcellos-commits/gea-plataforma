# Agente 11 — Pesquisa educacional avançada
- A suíte lexical cobre 117 consultas representativas sintéticas de oito grupos curriculares e casos adicionais de equivalência, grafia e ambiguidade.
- Reprodução adversarial: a consulta "segunda lei de Mendel" aceitava uma aula de "1ª lei de Mendel" quando a descrição repetia a consulta (relevância 0,7). O filtro de conceitos opostos só reconhecia a grafia por extenso.
- Corrigido em `backend/src/modules/estudos/pesquisa-educacional.mjs`: os ordinais numéricos de grau e lei são considerados no filtro de incompatibilidade; o ano escolar não é confundido com um ordinal de assunto.
- Acrescentei regressão em `api-tests/pesquisa.mjs`: título alheio com descrição repetida, 1ª/2ª leis de Mendel e equações de 1º/2º graus, incluindo positivo com indicação de série.
- Pesquisa lexical: 120/120 testes locais aprovados. Nenhuma consulta externa real, Wikipédia, coleta de dados pessoais, contratação ou implantação. A qualidade do conteúdo em vídeos reais permanece dependente da fonte e da curadoria.
