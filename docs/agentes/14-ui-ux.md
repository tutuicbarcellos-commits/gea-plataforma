# Agente 14 — UI/UX (redesign adiado)

**Escopo:** auditoria do screenshot fornecido e inspeção de `Central.css`, `Dashboard.jsx`, `MotorEstudos.jsx` e `motor-estudos.css`. A pedido explícito do usuário, nenhum estilo, layout ou componente visual foi alterado.

## Oportunidades para a futura fase

1. **Busca como ação principal.** No screenshot, o botão “Pesquisar materiais” se confunde com controle inativo, e o texto auxiliar compete na mesma linha. Adotar, quando autorizado, uma barra única com input e botão de ação destacados (azul/amarelo da identidade), estados ativo/indisponível claros, filtros em grade separada e texto auxiliar próximo da busca. A pesquisa por Enter e os rótulos devem permanecer.
2. **Resultados organizados por ação.** O screenshot mostra uma lista longa de títulos sob “Aulas complementares” e uma coluna de sessão concorrendo com o acervo. A futura estrutura pode usar seções ou abas por tipo (aulas, exercícios, flashcards, vídeos e materiais escolares), contagem e ações claras, com o diário acessível sem interromper o fluxo. Manter distinção entre acervo interno, vídeo externo e material oficial, inclusive estados vazio/carregando/erro.
3. **Padronizar hierarquia com o restante da Central.** Transferir para o acervo os tokens de cor, espaços, raio, tipografia e elevação definidos pela Central (sem copiar integralmente o banner). Reduzir a altura do cabeçalho, colocar ação de retorno consistente e empilhar filtros/diário em telas menores. O código atual tem duas superfícies visuais de acervo em contextos distintos: produção vista no screenshot e homologação `.pagina-acervo`; validar cada contexto antes de trocar a navegação.

## Critérios de não regressão

- Preservar marca e navegação da Central, filtros do 6º ao 3º EM, busca livre, informação de fonte, etapas, correção explicada, diário, favoritos e moderação por ano. Não reintroduzir Wikipédia nem IA.
- Testar as larguras 390, 768 e 1440 px, ausência de overflow horizontal; controles acionáveis >=44 px; contraste AA e foco visível; navegação teclado, Enter para pesquisar, Escape/retorno e foco restaurado; respeitar preferência de movimento reduzido.
- Verificar estados de consulta, vazio, falha da API e retry; nenhuma solicitação externa enquanto se digita; não esconder erros nem substituir funcionalidade por elementos decorativos. Confirmar com testes frontend e captura real após autorização do redesign.

**Status:** diagnóstico e critérios entregues; implementação visual deliberadamente pendente. Não foi realizada nova medição de contraste, captura remota ou teste de usabilidade com alunos.
