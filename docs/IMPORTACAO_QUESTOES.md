# Importação offline de questões de provas

O importador valida e gera um SQL **local**. Não pesquisa, baixa ou reproduz automaticamente questões externas, não acessa o Supabase e não transforma uma questão inválida em questão aprovada. O banco segue vazio de questões oficiais até que a escola valide e autorize um lote. O uso em autoestudo não equivale a uma avaliação oficial.

## Procedimento

1. Obtenha os materiais de uma instituição responsável e a autorização da reprodução; disponibilidade pública de uma prova não basta para autorizar a cópia. Confirme o gabarito definitivo, a situação válida e a compatibilidade com o ano e a disciplina. Revise pedagogicamente a explicação de cada resposta.
2. Exclua questões anuladas, ambíguas, com gabarito pendente ou que exigem imagem, gráfico, tabela, charge ou outro elemento não representável pela interface textual atual. Não altere uma questão oficial ou produza uma descrição substitutiva sem autorização e conferência. Se necessário, forneça apenas o link para a prova original.
3. Use lista JSON UTF-8 ou CSV UTF-8 com as mesmas colunas. No CSV, `opcoes` deve ser uma lista JSON entre aspas, e as confirmações devem ser `true/false` ou `sim/não`. No JSON, use booleanos reais, não strings ou números.
4. Valide offline na raiz do projeto:

```sh
python scripts/importar_questoes.py lote.json > lote.sql
python -m unittest discover -s scripts -p 'test_importar_questoes.py'
```

5. Se qualquer registro falhar, o processo termina com código 1, informa o número do item no stderr e não gera SQL parcial. Corrija a origem e repita. O arquivo de saída pode ficar vazio devido ao redirecionamento do shell, não é um lote válido.
6. Revise o SQL, arquive o manifesto de origem e as evidências de autorização e gabarito, e só aplique a transação em um banco de homologação autorizado. Não execute sobre banco real para testar; a regra de unicidade também rejeita registros que já existam no banco. Remova os registros de teste e não os publique.

## Formato obrigatório

| Campo | Validação |
|---|---|
| `instituicao` | Nome com até 160 caracteres. |
| `ano_prova` | Inteiro de 1900 até o ano atual. |
| `numero` | Identificador da questão/caderno com número, até 80 caracteres. Ex.: `caderno-a-01`. |
| `ano` | 6–9: Fundamental; 10–12: Ensino Médio. |
| `disciplina` | Nome exato no currículo da série. |
| `assunto` | Texto de 2 a 100 caracteres. |
| `pergunta` | Enunciado completo, de 2 a 10.000 caracteres, sem dependências ausentes. |
| `opcoes` | Lista de 2 a 6 textos distintos; máximo de 3.000 caracteres por alternativa. |
| `correta` | Texto exato de uma alternativa, confirmado no gabarito definitivo; não apenas a letra da alternativa. |
| `motivo` | Explicação pedagógica revisada, até 6.000 caracteres. Não aceite marcadores pendentes. |
| `fonte` | URL HTTPS pública da prova/fonte do conteúdo. |
| `licenca` | `CC0-1.0`, `CC-BY-4.0`, `CC-BY-SA-4.0`, `DOMINIO-PUBLICO` ou `AUTORIZACAO-EXPRESSA`. Licenças restritivas exigem avaliação separada e autorização compatível. |
| `nivel` | Nível pedagógico revisado, até 60 caracteres. |
| `validacao` | Literal `revisada`. |
| `situacao` | Literal `valida` (aceita acento em válida); outras situações são rejeitadas. |
| `gabarito_confirmado` | Booleano `true` após conferência do gabarito definitivo. |
| `fonte_gabarito` | URL HTTPS pública que referencia o gabarito definitivo conferido. |
| `autorizacao_reproducao` | Booleano `true` após conferência da permissão aplicável ao uso pretendido. |
| `fonte_autorizacao` | URL HTTPS pública com evidência da licença ou autorização conferida. Se a permissão for um documento privado, mantenha-o em fluxo institucional aprovado; não exponha documento/identificadores privados só para importar. |
| `autossuficiente` | Booleano `true` após verificar que o enunciado e as alternativas são completos na interface textual. |

Campos opcionais `anulada`, `depende_de_imagem` e `depende_de_tabela` devem ser `false` se presentes. Campos desconhecidos ou duplicados são rejeitados, assim como identidades repetidas no lote, caracteres de controle, opções duplicadas, dados demasiadamente grandes e inconsistências de disciplina em relação à série. Máximo de 5.000 questões e 20 MiB por arquivo. A restrição conservadora de referências visuais pode rejeitar uma questão que seria válida com revisão especializada; não burle o filtro.

### Exemplo exclusivamente sintético, para testes

Não constitui prova oficial nem declaração de direito sobre conteúdo de terceiros. As URLs são ilustrativas e não representam autorização ou gabarito reais.

```json
[
  {
    "instituicao": "Instituição sintética, não oficial",
    "ano_prova": 2025,
    "numero": "teste-01",
    "ano": 9,
    "disciplina": "Matemática",
    "assunto": "Adição",
    "pergunta": "Exercício sintético: quanto é 2 + 2?",
    "opcoes": ["3", "4", "5"],
    "correta": "4",
    "motivo": "Somando duas unidades a outras duas, obtemos quatro.",
    "fonte": "https://example.org/prova-sintetica.pdf",
    "licenca": "AUTORIZACAO-EXPRESSA",
    "nivel": "Básico",
    "validacao": "revisada",
    "situacao": "valida",
    "gabarito_confirmado": true,
    "fonte_gabarito": "https://example.org/gabarito-sintetico.pdf",
    "autorizacao_reproducao": true,
    "fonte_autorizacao": "https://example.org/permissao-sintetica",
    "autossuficiente": true
  }
]
```

## Limites

A validação de URLs é sintática e conservadora (HTTPS, domínio público, sem credenciais/segredos, sem endereços locais/IP literais ou controles). Não consulta DNS, redirecionamentos, disponibilidade, reputação, gabarito ou conteúdo legal. A declaração do responsável e a conferência são centrais; o importador não prova a verdadeira existência de autorização, licença, gabarito ou completude visual. Os URLs de evidência são incluídos como comentários do SQL; o esquema atual não os armazena em colunas separadas. **Preservar o manifesto e o SQL é obrigatório para rastreabilidade.** Nunca envie este arquivo para um serviço externo apenas para validação.

O front-end usa o texto original das alternativas para corrigir e salvar uma cópia da resolução. O importador limita o tamanho da resposta individual para que ela caiba no esquema do histórico. Não importe avaliações formais nem resultados de estudantes.
