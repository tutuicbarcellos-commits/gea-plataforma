"""Valida lote autorizado e autossuficiente antes de gerar SQL local.

Sem rede, conexão com banco ou importação automática. A confirmação humana do
gabarito, da licença e da completude continua obrigatória.
"""
import argparse
import csv
import datetime
import ipaddress
import json
import pathlib
import re
import sys
import unicodedata
from urllib.parse import parse_qsl, urlsplit

MAX_LOTE = 5000
MAX_ARQUIVO = 20 * 1024 * 1024
COMUNS = {
    "Matemática", "Português", "Filosofia", "Ensino Religioso", "Artes",
    "História", "Geografia", "Inglês", "Educação Física",
}
ENSINO_MEDIO = {"Física", "Química", "Literatura", "Produção Textual", "Sociologia", "Biologia"}
# Listagem intencionalmente restrita, sem licenças com condição de não uso
# comercial / sem derivação. Uma permissão expressa pode cobrir casos especiais.
LICENCAS = {"CC0-1.0", "CC-BY-4.0", "CC-BY-SA-4.0", "DOMINIO-PUBLICO", "AUTORIZACAO-EXPRESSA"}
OBRIGATORIOS = {
    "instituicao", "ano_prova", "numero", "ano", "disciplina", "assunto",
    "pergunta", "opcoes", "correta", "motivo", "fonte", "licenca", "nivel",
    "validacao", "situacao", "gabarito_confirmado", "fonte_gabarito",
    "autorizacao_reproducao", "fonte_autorizacao", "autossuficiente",
}
OPCIONAIS = {"anulada", "depende_de_imagem", "depende_de_tabela"}
META_VISUAL = r"(?:image(?:m|ns)|figuras?|graficos?|tabelas?|mapas?|charges?|tirinhas?|diagramas?|ilustrac(?:ao|oes)|fotografias?|quadrinhos?|esquemas?)"
REFERENCIA_VISUAL = re.compile(
    r"\b" + META_VISUAL + r"\s+(?:a seguir|abaixo|acima|ao lado|anex[ao]s?|seguintes?|anteriores?|apresentad[ao]s?|\d+)\b"
    r"|\b(?:observe|veja|analise|considere|interprete|use|utilize|complete|leia|conforme|segundo|de acordo com|com base n[oa])\s+(?:[oa]s?\s+)?"
    + META_VISUAL + r"\b(?!\s+periodica\b)"
)
MARCADOR_VISUAL = re.compile(
    r"<\s*(?:img|svg|table|iframe)\b|!\[[^\]]*\]\s*\(|\[\s*" + META_VISUAL + r"(?:\b[^\]]*)?\]",
    re.I,
)
DOMINIO = re.compile(
    r"(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$",
    re.I,
)
DOMINIOS_LOCAIS = (
    ".localhost", ".local", ".internal", ".invalid", ".test", ".example",
    ".lan", ".onion", ".home", ".arpa", ".corp",
)
DOMINIOS_WIKI = ("wikipedia.org", "wikimedia.org", "wikidata.org")
PARAMETROS_SECRETOS = {
    "token", "accesstoken", "refreshtoken", "auth", "authorization", "apikey",
    "password", "session", "sessionid", "signature", "sig", "xamzsignature",
    "xamzcredential", "xamzsecuritytoken", "key",
}


class LoteInvalido(ValueError):
    """Falha de validação sem imprimir conteúdo bruto do registro."""


def normalizar(valor):
    return "".join(c for c in unicodedata.normalize("NFD", valor.casefold())
                   if unicodedata.category(c) != "Mn")


def texto(row, chave, limite, *, multiline=False, minimo=1):
    valor = row.get(chave)
    if not isinstance(valor, str):
        raise LoteInvalido(f"{chave}: texto obrigatório")
    # Rejeita inclusive NUL, controles de direção e caracteres invisíveis.
    if any(unicodedata.category(c).startswith("C") and
           not (multiline and c in "\n\r\t") for c in valor):
        raise LoteInvalido(f"{chave}: caracteres de controle não permitidos")
    valor = valor.strip()
    if not minimo <= len(valor) <= limite:
        raise LoteInvalido(f"{chave}: comprimento inválido")
    if not multiline and any(c in "\n\r\t" for c in valor):
        raise LoteInvalido(f"{chave}: use uma linha")
    return valor


def inteiro(valor, chave, minimo, maximo):
    if type(valor) is int:
        numero = valor
    elif isinstance(valor, str) and re.fullmatch(r"[0-9]{1,4}", valor.strip()):
        numero = int(valor)
    else:
        raise LoteInvalido(f"{chave}: inteiro obrigatório")
    if not minimo <= numero <= maximo:
        raise LoteInvalido(f"{chave}: fora da faixa permitida")
    return numero


def booleano(valor, chave, *, esperado, csv_origem=False):
    if csv_origem and isinstance(valor, str):
        if valor.strip().casefold() in {"true", "sim"}:
            valor = True
        elif valor.strip().casefold() in {"false", "nao", "não"}:
            valor = False
    if type(valor) is not bool or valor is not esperado:
        raise LoteInvalido(f"{chave}: confirmação explícita obrigatória ({str(esperado).lower()})")
    return valor


def url_publica(row, chave):
    valor = texto(row, chave, 2048)
    if any(c.isspace() or c == "\\" for c in valor) or re.search(r"%(?:0[0-9a-f]|1[0-9a-f]|7f|5c)", valor, re.I):
        raise LoteInvalido(f"{chave}: endereço HTTPS inseguro")
    try:
        url = urlsplit(valor)
        host = url.hostname or ""
        if (url.scheme != "https" or url.username is not None or url.password is not None
                or not host or url.port not in (None, 443) or url.netloc.endswith(":")
                or not host.isascii() or not DOMINIO.fullmatch(host)
                or host.endswith(DOMINIOS_LOCAIS)):
            raise ValueError("URL não pública")
        try:
            ipaddress.ip_address(host)
        except ValueError:
            pass
        else:
            raise ValueError("IP literal")
        if any(re.sub(r"[^a-z0-9]", "", k.lower()) in PARAMETROS_SECRETOS
               for k, _ in parse_qsl(url.query, max_num_fields=100)):
            raise ValueError("parâmetro de credencial")
    except (TypeError, ValueError) as exc:
        raise LoteInvalido(f"{chave}: use endereço HTTPS de domínio público, sem credenciais") from exc
    if any(host == dominio or host.endswith("." + dominio)
           for dominio in DOMINIOS_WIKI):
        raise LoteInvalido(f"{chave}: fonte enciclopédica excluída do acervo")
    # Verifica a forma, não a integridade, o destino de redirecionamentos ou DNS.
    return valor


def opcoes_validas(valor):
    if isinstance(valor, str):
        try:
            valor = json.loads(valor)
        except json.JSONDecodeError as exc:
            raise LoteInvalido("opcoes: lista JSON inválida") from exc
    if not isinstance(valor, list) or not 2 <= len(valor) <= 6:
        raise LoteInvalido("opcoes: informe de 2 a 6 textos distintos")
    opcoes = [texto({"opcao": s}, "opcao", 3000, multiline=True) for s in valor]
    chaves = {" ".join(unicodedata.normalize("NFC", o).casefold().split()) for o in opcoes}
    if len(chaves) != len(opcoes):
        raise LoteInvalido("opcoes: alternativas repetidas")
    return opcoes


def validar_item(row, *, csv_origem=False):
    if not isinstance(row, dict):
        raise LoteInvalido("registro deve ser um objeto")
    faltantes = OBRIGATORIOS - row.keys()
    if faltantes:
        raise LoteInvalido("campos obrigatórios ausentes: " + ", ".join(sorted(faltantes)))
    if row.keys() - OBRIGATORIOS - OPCIONAIS:
        raise LoteInvalido("campos não reconhecidos no formato de importação")
    if normalizar(texto(row, "situacao", 20)) != "valida":
        raise LoteInvalido("situacao: não importe questões anuladas, inválidas ou pendentes")
    if texto(row, "validacao", 20) != "revisada":
        raise LoteInvalido("validacao: revisão pedagógica obrigatória")
    for chave in ("gabarito_confirmado", "autorizacao_reproducao", "autossuficiente"):
        booleano(row[chave], chave, esperado=True, csv_origem=csv_origem)
    for chave in OPCIONAIS:
        if chave in row and not (csv_origem and row[chave] == ""):
            booleano(row[chave], chave, esperado=False, csv_origem=csv_origem)

    licenca = texto(row, "licenca", 40).upper()
    if licenca not in LICENCAS:
        raise LoteInvalido("licenca: identifique licença aceita ou AUTORIZACAO-EXPRESSA com evidência")
    fonte = url_publica(row, "fonte")
    fonte_gabarito = url_publica(row, "fonte_gabarito")
    fonte_autorizacao = url_publica(row, "fonte_autorizacao")
    ano_prova = inteiro(row["ano_prova"], "ano_prova", 1900, datetime.date.today().year)
    ano = inteiro(row["ano"], "ano", 6, 12)
    numero = row["numero"]
    if type(numero) is int:
        if numero < 1:
            raise LoteInvalido("numero: identificador inválido")
        numero = str(numero)
    numero = texto({"numero": numero}, "numero", 80)
    if not re.fullmatch(r"[\w./ -]+", numero) or not any(c.isdigit() for c in numero):
        raise LoteInvalido("numero: identifique o caderno e a questão")
    instituicao = texto(row, "instituicao", 160)
    disciplina = texto(row, "disciplina", 60)
    grade = COMUNS | ({"Ciências da Natureza"} if ano <= 9 else ENSINO_MEDIO)
    if disciplina not in grade:
        raise LoteInvalido("disciplina: não pertence à série selecionada")
    assunto = texto(row, "assunto", 100, minimo=2)
    pergunta = texto(row, "pergunta", 10000, multiline=True, minimo=2)
    opcoes = opcoes_validas(row["opcoes"])
    correta = texto(row, "correta", 3000, multiline=True)
    motivo = texto(row, "motivo", 6000, multiline=True, minimo=2)
    nivel = texto(row, "nivel", 60)
    if correta not in opcoes or normalizar(correta) in {"anulada", "sem gabarito", "pendente", "desconhecido"}:
        raise LoteInvalido("correta: gabarito precisa corresponder ao texto exato de uma alternativa válida")
    if re.fullmatch(r"(?:sem justificativa|pendente|a verificar|nao informado|n/a|nenhum)", normalizar(motivo)):
        raise LoteInvalido("motivo: inclua explicação objetiva revisada")
    for trecho in (pergunta, *opcoes, motivo):
        texto_normalizado = normalizar(trecho)
        if MARCADOR_VISUAL.search(texto_normalizado) or REFERENCIA_VISUAL.search(texto_normalizado):
            raise LoteInvalido("questão remete a imagem/tabela/elemento indisponível na interface textual")
    # O fluxo de prática grava uma cópia da questão e da resposta no JSON
    # individual em estudos_resultados (limite de 50.000 bytes).
    tentativa = [{
        "pergunta": pergunta, "opcoes": opcoes, "certa": correta,
        "motivo": motivo, "escolha": max(opcoes, key=lambda s: len(s.encode())),
        "id": 9223372036854775807,
    }]
    if len(json.dumps(tentativa, ensure_ascii=False).encode()) > 48000:
        raise LoteInvalido("questão excede tamanho seguro para salvar a resolução")

    return {
        "instituicao": instituicao, "ano_prova": ano_prova, "numero": numero,
        "ano": ano, "disciplina": disciplina, "assunto": assunto,
        "pergunta": pergunta, "opcoes": opcoes, "correta": correta, "motivo": motivo,
        "fonte": fonte, "licenca": licenca, "nivel": nivel,
        "fonte_gabarito": fonte_gabarito, "fonte_autorizacao": fonte_autorizacao,
    }


def validar_lote(rows, *, csv_origem=False):
    if not isinstance(rows, list) or not 1 <= len(rows) <= MAX_LOTE:
        raise LoteInvalido(f"envie um lote de 1 a {MAX_LOTE} registros")
    vistos, validados = set(), []
    for n, row in enumerate(rows, 1):
        try:
            item = validar_item(row, csv_origem=csv_origem)
            chave = (normalizar(item["instituicao"]), item["ano_prova"],
                     normalizar(item["numero"]), item["ano"])
            if chave in vistos:
                raise LoteInvalido("questão repetida")
            vistos.add(chave)
            validados.append(item)
        except LoteInvalido as exc:
            raise LoteInvalido(f"Item {n}: {exc}") from exc
    return validados


def objetos_sem_duplicatas(pares):
    objeto = {}
    for chave, valor in pares:
        if chave in objeto:
            raise LoteInvalido("campo JSON repetido")
        objeto[chave] = valor
    return objeto


def ler_lote(src):
    if src.suffix.lower() not in {".json", ".csv"}:
        raise LoteInvalido("use um arquivo JSON ou CSV UTF-8")
    if src.stat().st_size > MAX_ARQUIVO:
        raise LoteInvalido("arquivo acima de 20 MiB; divida o lote")
    with src.open(encoding="utf-8-sig", newline="") as f:
        if src.suffix.lower() == ".csv":
            leitor = csv.DictReader(f, strict=True)
            nomes = leitor.fieldnames or []
            if len(set(nomes)) != len(nomes):
                raise LoteInvalido("colunas CSV repetidas")
            return list(leitor), True
        return json.load(f, object_pairs_hook=objetos_sem_duplicatas), False


def sql_literal(s):
    return "'" + s.replace("'", "''") + "'"


def gerar_sql(items):
    colunas = ("instituicao", "ano_prova", "numero", "ano", "disciplina",
               "assunto", "pergunta", "opcoes", "correta", "motivo", "fonte", "licenca", "nivel")
    saida = ["begin;", "set local standard_conforming_strings=on;"]
    for i, item in enumerate(items, 1):
        # Evidências permanecem também no manifesto original. Os comentários
        # não são dados no banco: arquive manifesto e SQL para auditoria.
        saida.append(f"-- Item {i}: gabarito confirmado em {item['fonte_gabarito']}")
        saida.append(f"-- Item {i}: reprodução autorizada em {item['fonte_autorizacao']}")
        valores = []
        for campo in colunas:
            v = item[campo]
            if campo in {"ano", "ano_prova"}:
                valores.append(str(v))
            elif campo == "opcoes":
                valores.append(sql_literal(json.dumps(v, ensure_ascii=False)) + "::jsonb")
            else:
                valores.append(sql_literal(v))
        saida.append("insert into public.gea_questoes(" + ",".join(colunas) + ") values ("
                     + ",".join(valores) + ");")
    return "\n".join([*saida, "commit;"]) + "\n"


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("arquivo", type=pathlib.Path, help="manifesto de questões JSON ou CSV")
    args = parser.parse_args(argv)
    try:
        dados, csv_origem = ler_lote(args.arquivo)
        sql = gerar_sql(validar_lote(dados, csv_origem=csv_origem))
    except (LoteInvalido, OSError, UnicodeError, csv.Error, json.JSONDecodeError) as exc:
        mensagem = str(exc) if isinstance(exc, LoteInvalido) else "não foi possível ler um lote UTF-8 válido"
        print("Lote rejeitado: " + mensagem + ". Nenhum SQL foi gerado.", file=sys.stderr)
        return 1
    sys.stdout.write(sql)
    return 0


if __name__ == "__main__":
    sys.exit(main())
