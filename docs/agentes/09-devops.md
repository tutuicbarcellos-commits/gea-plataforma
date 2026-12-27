# Agente 09 — DevOps & Release Engineer

## Verificação somente leitura
Consulta atual ao GitHub (`compare_commits`, base main, head conecta/estudos-v2-homologacao): estado **diverged**, 5 commits adiante, 1 atrás, 65 arquivos no diff. Check Vercel **success** para produção `3b621f35b141126b33800974d6fee74cb3dbef3e` (deployment FbW24CCsx4ZsbyZgbCZJam4JRz2a), e prévia `c79cedc74f839ad55a19adf73c5a572d166e6959` (Er5t6i6YpCNwF1Q9dTLagu7jF1cp). O sucesso de build não demonstra equivalência funcional nem validação remota do banco.

## Portão de promoção
1. Integrar a versão mais recente do main na homologação, revisar conflitos sem apagar o hotfix que remove consultas automáticas e filtra fontes/URL da Wikipédia; incluir regressão do agente 03 e correção de API do 04. Revisar diff da nova candidata, preservar design, confirmar ausência de segredos no commit e CSP.
2. Executar frontend, API, importador, build e SQL em ambiente isolado (sem dados/credenciais reais de alunos). Confirmar navegação com conta sintética, RLS, moderação e resposta real do endpoint de vídeo apenas em homologação e mediante configuração autorizada. Fixar SHA e aprovar status da Vercel desse SHA.
3. Banco: histórico de migrações vazio não equivale a schema vazio; comparar catálogo com 0012 e preparar 0013–0018 conforme relatório 05. Backup/restauração verificáveis e janela de manutenção antes de qualquer escrita. Não expor esquema parcial sem a segmentação e cotas da 0018. A mudança de RPC de moderação em 0016 exige aplicação e frontend coordenados.
4. Produção apenas após autorização explícita. Promover o SHA aprovado, conferir alias/destino real, status, rotas e saúde. A chave do YouTube permanece exclusivamente no backend. Monitorar erros agregados e quota, não coletar termos reais dos estudantes. Nenhuma contratação ou habilitação de cobrança.
5. Reversão: manter SHA do último deploy estável e backup. Reverter alias/código para versão anterior somente se compatível com o schema novo; se a antiga RPC não funcionar com 0016, suspender escrita/moderação ou corrigir para frente com verificação. Não apagar colunas/tabelas com dados, não restaurar snapshot sobre novas escritas sem avaliação/autorização. Confirmar políticas de acesso e ausência de exposição entre anos antes de reativar.

Nenhuma mudança de repositório, Vercel, Supabase ou credenciais nesta revisão.
