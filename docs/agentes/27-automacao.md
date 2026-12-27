# Agente 27 — Automação autônoma e reproduzível

Entrega: `scripts/validar_entrega.sh`, a partir da raiz do GEA:

```bash
bash scripts/validar_entrega.sh
```

O script verifica Node 20+, npm, Python 3 e dependências locais, executa frontend, backend, API, importador, build e quatro suites SQL isoladas no PGlite. Integrações são configuradas com valores sintéticos e domínio reservado `.invalid`; as suites atuais usam fixtures e mocks. Não instala dependências, altera arquivos de configuração, publica deploy, faz migração remota ou usa dados reais. A compilação escreve apenas em diretórios locais de build. Execute com dependências previamente presentes; se PGlite/pg_trgm estiver ausente, reporta SQL pendente e retorna 2. Qualquer suite falha retorna 1, com resumo de todas as etapas; saída 0 exige aprovação de todas. A checagem não é uma sandbox de rede, não valida credenciais/integrações reais e não constitui autorização para produção.

## Evidência

Execução local integral no ambiente de trabalho atual: 227 testes frontend (17 arquivos), 1 backend, 133 API, 13 importador: **374 testes aprovados**, build Vite concluído, 4 suites SQL aprovadas, zero etapas com falha/pendência. O total de testes é o observado nessa execução, sujeito a mudanças futuras na árvore de trabalho. Sintaxe bash validada.
