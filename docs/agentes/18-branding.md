# Agente 18 — Branding & Creative Director

**Escopo:** revisão da identidade corrente e da referência visual fornecida pelo usuário. O redesign do Acervo fica para a próxima fase; nenhum asset, CSS ou componente foi modificado.

## Sistema visual a preservar

- Marca Conecta GEA: manter o arquivo `frontend/public/conecta-gea.png` usado em `LogoConecta.jsx`, proporções originais e texto alternativo. O diretório contém diversas versões de logo; não substituí-las automaticamente nem criar uma nova marca.
- Fonte de verdade: `frontend/src/styles/tokens.css`: azul principal #0055ED, amarelo #FFDA00, ciano #00D4ED, turquesa #00BBD4, rosa #FF1686; fundo #F4F7FC, branco #FFFFFF e texto escuro #10143F. Em superfícies amarelas e ciano, preferir texto escuro. Reservar azul para navegação e progresso; amarelo para ação principal e destaque; cores vivas adicionais para identificação de disciplinas e feedback funcional, evitando excesso.
- Tipografia existente: Outfit para títulos e Plus Jakarta Sans para corpo. Raios de 14–22 px, superfícies claras, bordas suaves e sombras discretas. `Central.css` acrescenta hero azul, ação principal amarela, cards brancos, ilustrações e comportamento responsivo. Manter a leitura e a navegação existentes antes de alterar formas.
- Ícones e microinterações: priorizar consistência com os atalhos e disciplinas atuais, com texto visível ao lado dos ícones, sem ornamentação que confunda a função. `Central.css` já condiciona animações a `prefers-reduced-motion:no-preference`; preservar essa condição. Respeitar o pedido de design vivo sem introduzir gradientes roxos, novas marcas ou elementos visuais invasivos.

## Comunicação visual para a próxima fase

1. **Central de Estudos Conecta:** “Escolha o que estudar. Aprenda, pratique e revise no seu ritmo.” — proposta de descrição institucional para apresentação, não texto adicional obrigatório do dashboard.
2. **Acervo:** entrada de busca como prioridade; separar visualmente conteúdo autoral, videoaula, exercício e material compartilhado. Identificar origem e ano de ensino com rótulos úteis, nunca badges decorativos. Dar destaque à ação “Pesquisar”; não prometer conteúdo disponível para qualquer assunto.
3. **Compartilhamento:** “Envie seu resumo para revisão.” Mostrar aprovação, tempo de revisão e rejeição apenas quando reais, mantendo informação de autoria e comunidade segura. Evitar linguagem de vigilância, competitividade ou promessa de notas; não publicar ranking individual de menores.
4. **Erros e progresso:** comunicar evolução como oportunidade de estudo (“Revise este conteúdo”), sem humilhar o aluno. Estado correto/incorreto deve ter texto e ícone, não depender apenas de cor; diferenciar a ação de retomar, revisar erro e concluir prática.

## Critérios de aceitação para o futuro redesign

Comparar screenshots da Central/acervo atuais com a proposta nas larguras 390, 768 e 1440 px; validar mesma marca e navegação, contraste de nível AA, foco visível, rótulos, texto completo e uso por teclado. Não alterar tema global, logo, estrutura de anos, busca, fonte de material ou fluxo de notas durante este trabalho. Qualquer desenho novo só após autorização do usuário e verificação dos fluxos.

**Estado:** regras e textos propostos; sem redesign, alteração remota, teste visual novo ou publicação de campanha.
