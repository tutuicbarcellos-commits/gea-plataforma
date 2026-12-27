#!/usr/bin/env bash
# Validação local. Não instala pacotes, não publica, não acessa Supabase/YouTube reais.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

for comando in node npm python3; do
  if ! command -v "$comando" >/dev/null 2>&1; then
    printf 'ERRO: dependência obrigatória ausente: %s\n' "$comando" >&2
    exit 2
  fi
done
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 20 ? 0 : 1)'; then
  printf 'ERRO: Node.js 20+ é obrigatório.\n' >&2
  exit 2
fi
if [[ ! -x node_modules/.bin/vitest || ! -x node_modules/.bin/vite ]]; then
  printf 'ERRO: dependências locais indisponíveis. Instale as dependências conforme package-lock.json.\n' >&2
  exit 2
fi

# Sobrescreve explicitamente integrações reais. O domínio .invalid é reservado.
export VITE_SUPABASE_URL=https://gea-validation.invalid
export VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_synthetic_validation
export SUPABASE_URL="$VITE_SUPABASE_URL"
export SUPABASE_PUBLISHABLE_KEY="$VITE_SUPABASE_PUBLISHABLE_KEY"
export YOUTUBE_API_KEY=synthetic-validation-only
unset SUPABASE_SERVICE_ROLE_KEY SUPABASE_ACCESS_TOKEN SUPABASE_DB_PASSWORD

falhas=0
pendencias=0
executar() {
  local nome=$1
  shift
  printf '\n===== %s =====\n' "$nome"
  if "$@"; then
    printf 'OK: %s\n' "$nome"
  else
    printf 'FALHOU: %s\n' "$nome" >&2
    falhas=$((falhas + 1))
  fi
}

executar Frontend npm test -w frontend
executar Backend npm test -w backend
executar API node --test api-tests/*.mjs
executar Importador python3 -m unittest discover -s scripts -p test_importar_questoes.py
executar Build npm run build -w frontend

if node --input-type=module -e 'await import("@electric-sql/pglite"); await import("@electric-sql/pglite/contrib/pg_trgm")' 2>/dev/null; then
  for arquivo in supabase/tests/*.mjs; do
    executar "SQL local: $arquivo" node "$arquivo"
  done
else
  printf '\nPENDENTE: PGlite com pg_trgm indisponível. SQL não executado; validação INCOMPLETA.\n' >&2
  pendencias=$((pendencias + 1))
fi

printf '\nResumo: %s etapa(s) com falha, %s etapa(s) pendente(s).\n' "$falhas" "$pendencias"
if (( falhas > 0 )); then exit 1; fi
if (( pendencias > 0 )); then exit 2; fi
printf 'Validação automatizada local concluída. Não equivale à aprovação para produção.\n'
