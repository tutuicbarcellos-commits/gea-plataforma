# GEA — revisão independente de segurança e requisitos

**Data de referência:** 27/12/2026.  
**Escopo:** Central de Estudos e dependências de acesso, pesquisa e publicação. Revisão estática do pacote local, leitura dos prompts fornecidos, banco PostgreSQL isolado e contas sintéticas. Sem uso de dados reais de estudantes, testes ofensivos em produção, implantação, alterações em serviços externos ou verificação de credenciais reais. Não constitui certificação de segurança ou de conformidade legal.

## Resumo executivo

O GEA é uma plataforma estudantil, não um sistema de avaliação oficial. A busca deve aceitar termos livres sem depender de IA, mas jamais afirmar que encontrou um material inexistente. O acervo curricular deve permitir consultar outros anos; os materiais compartilhados por estudantes precisam respeitar o ano informado, a moderação e a privacidade. O site não deve expor chaves privadas, implementar compras, contratar serviços pagos ou mudar sua identidade visual apenas para cumprir um protocolo genérico.

A vulnerabilidade de autorização mais relevante da base local estava na Biblioteca: a interface filtrava por ano, mas a visão SQL, os arquivos e a cópia dos resumos publicados no acervo não aplicavam esse filtro. A migração `0018_security_limits.sql` aplica a segmentação nas três camadas e acrescenta cotas defensivas. **Ainda não se trata de isolamento por matrícula verificada**, porque o ano do perfil é escolhido e alterável pelo usuário. Não se deve divulgar a Biblioteca como área confidencial exclusiva de um grupo real de estudantes sem resolver a verificação institucional.

## Matriz de achados

As prioridades abaixo guiam a liberação do pacote, não alegam incidentes observados na versão publicada.

| Prioridade | Evidência da base/revisão | Resolução / estado |
|---|---|---|
| P1 — autorização entre anos | `0013_estudos.sql`: `gea_biblioteca`, `gea_arquivo_liberado`; `0008_motor_estudos.sql`: política de recursos publicados; `0013_estudos.sql`: moderação copia resumo/link para `estudos_recursos`. | **Corrigido localmente** na 0018. Publicados e favoritados, arquivo, busca RPC e leitura direta respeitam o ano selecionado; autor continua acessando seu histórico/arquivo e administração preserva moderação. |
| P1 — matrícula não verificada | `EstudosPage.jsx` permite alterar o ano; `0007_conecta_estudos.sql` permite ao estudante modificar seu próprio perfil de estudos. | **Pendente de decisão escolar**. Separação por ano é funcional, não autorização comprovada de matrícula. Para grupos reais: ano de estudo livre separado do ano institucional verificado e somente administradores autorizados podem alterar este último. Não importar listas reais para testes. |
| P1 — migrações e variáveis no ambiente publicado | A base local contém 0001–0018 e depende de configuração Supabase e YouTube. | **Não verificado em ambiente publicado** nesta revisão; comparar versões e grants atuais, testar em banco descartável, confirmar ambiente/credenciais e rollback antes de liberar. Não repetir migrações nem aplicá-las diretamente na produção para testar. |
| P1 — conteúdo de arquivos | `Biblioteca.jsx` valida tipo, tamanho e bytes iniciais no cliente; bucket privado de 10 MB, aprovação exige a presença do arquivo. Requisições diretas ao Storage não passam pelo código cliente. | **Parcial**. Moderação, lista MIME e acesso privado ajudam, mas não são antimalware, sanitização de PDF, antivazamento ou verificação real de tipo. Validar em servidor/quarentena antes de disponibilizar arquivos a menores. |
| P1 — custos e abuso da busca externa | `api/videoaulas.mjs` usa autenticação, filtros, cache e contadores em memória; instâncias serverless podem executar independentes e reiniciar. | **Parcial**. Limites locais não estabelecem teto global. Confirmar quotas e restrições da chave no provedor, limites orçamentários, alerta, política de bloqueio e cache/controle distribuído se necessário. Não ativar faturamento. |
| P2 — abuso de itens pessoais, monitorias e denúncias | `0013_estudos.sql`, `0014_denuncias.sql`: tamanho por item, permissões e denúncia única, mas sem teto agregado ou janela de solicitações. | **Corrigido localmente**: 1.200 itens pessoais e 2 MiB de chaves/JSON, 5 pedidos de monitoria e 10 denúncias por conta em 24 h; atualização que não aumenta o volume legado e exclusão continuam permitidas. Validação de concorrência real é uma etapa adicional de homologação. |
| P2 — links/URLs e publicação | Material do próprio estudante exige autorização; URL HTTPS e aprovação humana. URLs assinadas para arquivos usam 60 s no cliente. | **Parcial**. Após retirada, URLs já assinadas podem continuar válidas até expirar. Moderação precisa checar links suspeitos, direitos autorais, adequação, informações pessoais e conteúdo dos arquivos; nunca abrir arquivos desconhecidos com credenciais administrativas. |
| P2 — integridade das avaliações | `estudos_resultados` permite registrar resultado individual de prática; `0015_questoes.sql` não importa acervo oficial. Aluno pode conhecer as respostas do banco. | **Limitação explícita**. Resultado é autoestudo, não nota, certificação ou prova oficial. Para avaliação formal, exigiria outro fluxo com gabarito protegido, correção no servidor e regras aprovadas. |
| P2 — privacidade da pesquisa | Pesquisa livre pode conter PII; filtro de entrada identifica e rejeita alguns padrões (e-mail, URL, número longo), mas não todos (nomes, identificadores não padronizados, textos pessoais). | **Parcial**. Minimizar dados, só enviar assunto escolar, não enviar histórico/identidade à fonte de vídeo, aviso de finalidade, garantir ausência de logs de texto bruto ou tokens, retenção documentada e autorização escolar. |
| P2 — conteúdo audiovisual | Busca por relevância, visualizações, adequação e idioma depende dos metadados externos e pode apresentar lacunas. | **Parcial**. Visualizações não comprovam qualidade pedagógica. A curadoria e os filtros ajudam, mas não garantem conteúdo adequado à idade, legendas, fidelidade ou cobertura absoluta. Testar os termos exigidos e revisar os resultados em homologação. |
| P2 — acessibilidade digital | CSS contém foco visível e animação condicionada à preferência de movimento reduzido; formulários incluem rótulos e feedback. | **Parcial**. Sem auditoria completa neste escopo: testar teclado, zoom a 200%, contraste, leitor de tela, fluxos de erros, foco em diálogos e responsividade em 390/768/1440 px. Verificar WCAG 2.2 AA por método automatizado e manual; não declarar conformidade total sem evidência. |
| P3 — observabilidade/continuidade | Relatórios e scripts locais existem, mas medição de performance real, SLO, alertas e recuperação em produção não fazem parte desta revisão. | **Pendente operacional**. Verificar monitoramento agregado, backups restauráveis, política de retenção e responsáveis. Não criar integrações contínuas ou serviços pagos sem decisão. |

## Matriz de autorização observada com a migração 0018

| Operação | Anônimo | Estudante sem ano | Estudante de outro ano | Estudante mesmo ano | Autor | Administrador |
|---|---|---|---|---|---|---|
| Acervo curricular oficial | Não | Sim | Sim | Sim | Sim | Sim |
| Biblioteca aprovada de terceiro, por ano informado | Não | Não | Não | Sim | Se ano coincide | Sim |
| Busca de cópia colaborativa aprovada de terceiro | Não | Não | Não | Sim | Se ano coincide | Sim |
| Arquivo pendente de terceiro | Não | Não | Não | Não | Próprio | Sim |
| Arquivo aprovado de terceiro | Não | Não | Não | Sim | Próprio | Sim |
| Histórico individual (envios) | Não | Próprio | Próprio | Próprio | Próprio | Fila/histórico de moderação |
| Itens pessoais (rascunhos/favoritos/anotações) | Não | Próprios | Próprios | Próprios | Próprios | Próprios, não de terceiros |
| Enviar contribuição | Não | Não | Não no ano alheio | Sim | Sim no ano informado | Precisa perfil no ano para publicar como estudante |
| Aprovar publicação | Não | Não | Não | Não | Não | Sim |
| Revisar denúncias e orientar pedidos | Não | Não | Não | Não | Não | Sim |

A configuração do perfil de estudo é autodeclarada. Esta matriz não é substituta de uma política de matrícula real e não significa que as permissões de todos os outros módulos institucionais foram auditadas.

## Testes reproduzíveis

Em uma cópia local e com Node compatível:

```sh
npm install --no-save --package-lock=false @electric-sql/pglite@0.6.4
node supabase/tests/central.mjs
node supabase/tests/security-limits.mjs
```

**Resultado executado:** ambos os testes concluíram com código 0. O segundo carrega as migrações de estudos 0007–0018 em PGlite (PostgreSQL local com funções auth/storage simuladas). Usa seis identidades UUID sintéticas e verifica:

- autor/moderador/mesmo ano/outro ano/sem ano/anon;
- inexistência de acesso a pendentes, acesso por ano após aprovação e remoção da biblioteca após arquivamento;
- recursos colaborativos na consulta SQL e no RPC, preservando consulta de conteúdo curricular de outros anos;
- favoritos pessoais, acessos por mudança de ano, denúncia e moderação;
- cotas pelas duas medidas do armazenamento pessoal, UPSERT legítimo e recuperação de espaço pela exclusão;
- limite de cinco monitorias e dez denúncias por conta e leitura de moderação;
- ausência de privilégios de leitura para o papel anônimo.

O teste simula auth/storage e não afirma testar rede, tokens reais, operações de Storage reais, URL assinada, execução concorrente em múltiplas conexões, latência de PostgREST, migrations anteriores fora do escopo ou segurança do site inteiro. Nenhum exploit, tentativa de quebra de senha ou ataque de carga ocorreu contra produção.

## Aprovação e publicação: gates

Não divulgar o pacote como publicado até haver confirmação verificável de implantação. Na homologação, sem alunos reais:

1. Identificar a branch e comparar o pacote com a versão atual do repositório. Revisar dependências e código alterado; usar lockfile e configuração corretos.
2. Confirmar que o banco de teste está na versão de partida, salvar e verificar backup recuperável. Aplicar migrações faltantes somente uma vez, em ordem; a 0018 depende das 0013–0017. Conferir RLS, grants, views, funções e bucket. Ensaiar atualização e rollback; evitar apagar dados escolares.
3. Configurar Supabase URL + chave publicável, nunca service role no frontend. Conferir segredo YouTube só no servidor, chave limitada à API necessária, quotas, ausência de segredo no bundle/URLs/logs. Validar configuração do login e domínio Turnstile da homologação. Não remover CAPTCHA nem abrir permissões para contornar erro.
4. Rodar testes de unidade, integração, RLS, build e teste de navegação completo, incluindo respostas de erro: sem dados, conexão ausente, sessão expirada, bloqueio, timeout, quota excedida, upload interrompido, moderação obsoleta, busca sem resultado.
5. Testar estudantes sintéticos de anos distintos e administrador em browser; validar busca livre, filtros, ordenação por visualizações, vídeos, questão, erro explicado, material compartilhado, upload privado, retirar publicação, atualização persistente e retomada.
6. Realizar avaliação visual e de acessibilidade sem descaracterizar o layout; verificar segurança dos headers, CSP, dependências e logs sem dados pessoais. Investigar totais e status, não corpos de requisição/segredos.
7. Obter autorização institucional sobre tratamento e compartilhamento de materiais de menores; decidir sobre matrícula, quarentena de arquivos, moderadores e origem de questões. Obter autorização específica para mudanças irreversíveis, produção ou custos.
8. Publicar somente após validação em homologação e aprovação de mudanças. Monitorar saúde e regressões; se houver falha, interromper a expansão e restaurar versão conhecida. Não fazer testes destrutivos contra o site público.

## Cobertura dos prompts operacionais

O arquivo fornecido define papéis sobrepostos, atividades concretas e responsabilidades contínuas. Não é uma especificação de que cada agente humano ou cada subagente deve existir simultaneamente. Para esta frente:

- **Engenharia, auditoria independente, investigação de causa raiz e segurança:** revisão de fonte, política SQL, teste isolado e achados documentados.
- **Qualidade e automação:** testes reproduzíveis e gates; execução em produção e pentest somente em ambiente autorizado.
- **Privacidade, governança, FinOps, SRE e DevOps:** controles locais e plano de homologação; monitoramento real, orçamento, retenção, backup e resposta a incidentes requerem operação institucional.
- **Pesquisa, currículo, provas e acessibilidade cognitiva:** critérios de relevância, direitos autorais, correção pedagógica, ausência de notas oficiais e requisitos de UX; curadoria completa é contínua e educadores precisam validar conteúdo.
- **Marketing, branding, comunidade e dados analíticos:** melhoria educativa e preservação da marca; sem coleta invasiva, campanhas reais, disparos, rastreamento de menores ou dados fictícios de adoção. Métricas reais devem ser agregadas e aprovadas.
- **Pesquisa de comportamento e inovação:** hipóteses podem orientar o projeto; não confundir com feedback coletado. Entrevistas, testes com alunos e produção de novos conteúdos requerem supervisão e autorização.

O restante da implementação funcional e das verificações de frontend/backend é responsabilidade do relatório de integração da execução conjunta. Esta revisão não altera o desenho da interface e não introduz uso de IA na experiência escolar.

## Verificação adicional: importador de questões

O importador offline foi endurecido em `scripts/importar_questoes.py`: exige confirmação explícita da autorização, gabarito definitivo, situação válida, licença identificada, revisão e questão autossuficiente; bloqueia URLs inseguras e referências visuais indisponíveis. O lote é validado integralmente antes da emissão de uma transação, sem importação remota. **12 testes de unidade com fixtures sintéticas passaram.** Formato e limitações em `docs/IMPORTACAO_QUESTOES.md`; não foi incluída nenhuma questão oficial. URLs de evidência continuam no manifesto e em comentários SQL, e a verificação real da licença/gabarito permanece com a escola.
