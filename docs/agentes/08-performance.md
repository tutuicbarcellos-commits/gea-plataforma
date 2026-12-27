# Agente 08 — Performance e otimização

- Build local de produção Vite 8.3.8 com variáveis de ambiente sintéticas: 2.277 módulos transformados, 437 ms, bundle inicial JS 416,92 kB (122,31 kB gzip), runtime 7,65 kB (2,94 kB gzip), CSS inicial 54,22 kB (11,58 kB gzip). A página HTML inicial referencia apenas o JS inicial e preloader do runtime. Não é medição de rede/CPU de aluno.
- Lazy loading confirmado por inspeção: `App.jsx` faz importação dinâmica de `EstudosPage` e demais rotas; `Dashboard.jsx` separa `Amostra` e `MotorEstudos`. Chunks emitidos: EstudosPage 2,63 kB (1,25 kB gzip), Dashboard 64,90 kB (21,30 kB gzip), MotorEstudos 20,86 kB (6,91 kB gzip), FontesEstudo 68,79 kB (25,33 kB gzip). O acervo não está inteiro no bundle inicial; permanece a oportunidade de dividir dependências comuns após perfil real de rede.
- `Pesquisa.jsx` usa thumbnails com `loading="lazy"` e domínio youtube-nocookie para iframe interativo. Priorizar aferição de LCP/INP/CLS em rede móvel e evitar preload automático de vídeo; revisar a imagem de maior peso e dependências do chunk inicial antes de impor metas. Não medi Lighthouse, latência real, quota ou serviço externo. Resultado não equivale a desempenho comprovado em produção. Nenhum redesign ou operação remota.

Comando reproduzível: `VITE_SUPABASE_URL=https://local-test.supabase.co VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_test npm run build -w frontend`.

## Revalidação

Build repetido após retomada: sucesso em 258 ms, pesos idênticos. Diretório completo emitido: 11 MiB (inclui recursos estáticos, não equivale ao download inicial). Recomendo não reestruturar chunks antes de medir navegação e impacto em cache; medir a abertura de `/estudos` e do modal do acervo em perfil móvel antes e depois.
