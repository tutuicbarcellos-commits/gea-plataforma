"""Somente fixtures sintéticas: não são questões ou permissões oficiais."""
import copy
import csv
import json
import pathlib
import subprocess
import sys
import tempfile
import unittest

from importar_questoes import LoteInvalido, gerar_sql, ler_lote, validar_lote

SCRIPT = pathlib.Path(__file__).with_name("importar_questoes.py")


def fixture():
    return {
        "instituicao": "Instituição sintética, não oficial",
        "ano_prova": 2025,
        "numero": "teste-1",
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
        "situacao": "válida",
        "gabarito_confirmado": True,
        "fonte_gabarito": "https://example.org/gabarito-sintetico.pdf",
        "autorizacao_reproducao": True,
        "fonte_autorizacao": "https://example.org/permissao-sintetica",
        "autossuficiente": True,
    }


class ImportadorTest(unittest.TestCase):
    def rejeitar(self, **alteracoes):
        item = fixture()
        item.update(alteracoes)
        with self.assertRaises(LoteInvalido):
            validar_lote([item])

    def test_lote_valido_transacao_e_sql_escapado(self):
        item = fixture()
        item.update(pergunta="Quanto vale 2 + 2? 'teste' \\ exemplo; --")
        sql = gerar_sql(validar_lote([item]))
        self.assertTrue(sql.startswith("begin;\nset local standard_conforming_strings=on;\n"))
        self.assertTrue(sql.endswith("commit;\n"))
        self.assertIn("''teste''", sql)
        self.assertIn("::jsonb", sql)
        self.assertIn(item["fonte_gabarito"], sql)
        self.assertIn(item["fonte_autorizacao"], sql)

    def test_rejeita_questao_anulada_e_pendente(self):
        for situacao in ("anulada", "cancelada", "pendente", "", "revogada"):
            with self.subTest(situacao=situacao):
                self.rejeitar(situacao=situacao)
        self.rejeitar(anulada=True)

    def test_rejeita_gabarito_ausente_ou_nao_confirmado(self):
        for alteracao in (
            {"correta": ""}, {"correta": "6"}, {"correta": "A"},
            {"gabarito_confirmado": False}, {"gabarito_confirmado": "true"},
            {"fonte_gabarito": ""}, {"validacao": "pendente"},
            {"motivo": "sem justificativa"},
        ):
            with self.subTest(alteracao=alteracao):
                self.rejeitar(**alteracao)
        for chave in ("correta", "gabarito_confirmado", "fonte_gabarito", "validacao"):
            with self.subTest(chave=chave):
                item = fixture()
                del item[chave]
                with self.assertRaises(LoteInvalido):
                    validar_lote([item])

    def test_licenca_necessita_confirmacao_e_evidencia(self):
        for alteracao in (
            {"licenca": "não autorizada"}, {"licenca": "desconhecida"},
            {"licenca": "CC BY-ND 4.0"}, {"licenca": "direitos reservados"},
            {"autorizacao_reproducao": False}, {"autorizacao_reproducao": 1},
            {"autorizacao_reproducao": "sim"}, {"fonte_autorizacao": ""},
        ):
            with self.subTest(alteracao=alteracao):
                self.rejeitar(**alteracao)

    def test_rejeita_dependencias_visuais(self):
        for pergunta in (
            "Observe a imagem abaixo e marque uma alternativa.",
            "De acordo com a tabela 1, qual é a resposta?",
            "O gráfico a seguir apresenta a função.",
            "Use [FIGURA AUSENTE].",
            "Observe <img src='imagem.png'>.",
            "Analise ![Imagem](figura.png).",
            "Interprete a tirinha e responda.",
        ):
            with self.subTest(pergunta=pergunta):
                self.rejeitar(pergunta=pergunta)
        self.rejeitar(depende_de_imagem=True)
        self.rejeitar(depende_de_tabela=True)
        self.rejeitar(autossuficiente=False)
        self.rejeitar(opcoes=["[Imagem 2]", "4", "5"])
        self.rejeitar(motivo="Conforme a figura acima, a alternativa 4 é correta.")

    def test_fonte_enciclopedica_excluida_em_todos_campos(self):
        for chave in ("fonte", "fonte_gabarito", "fonte_autorizacao"):
            for url in ("https://pt.wikipedia.org/wiki/Sintetico",
                        "https://commons.wikimedia.org/wiki/Sintetico",
                        "https://www.wikidata.org/wiki/Sintetico"):
                with self.subTest(chave=chave, url=url):
                    self.rejeitar(**{chave: url})
        item = fixture()
        item["fonte"] = "https://example.org/curso/wikipedia-analise"
        self.assertEqual(validar_lote([item])[0]["fonte"], item["fonte"])

    def test_pergunta_textual_sobre_tabela_periodica(self):
        item = fixture()
        item.update(
            ano=10, disciplina="Química", assunto="Tabela periódica",
            pergunta="Conforme a tabela periódica, qual é o número atômico do hélio?",
            opcoes=["1","2","3"], correta="2",
            motivo="O átomo de hélio tem dois prótons.",
        )
        self.assertEqual(validar_lote([item])[0]["correta"], "2")

    def test_urls_invalidas_em_todos_campos(self):
        urls = [
            "http://example.org/fonte", "file:///tmp/fonte",
            "javascript:alert(1)", "https://example.org@evil.net/",
            "https://user:senha@example.org/", "https://localhost/a",
            "https://127.0.0.1/a", "https://[::1]/a", "https://192.168.1.1/a",
            "https://intranet.local/a", "https://good.net:444/a",
            "https://good.net\\@evil.net/", "https://good.net/%0afoo",
            "https://good.net/a?access_token=segredo", "https://good.net/a?x-amz-signature=segredo",
            "https://good.net/a b", "https://good.net/a\n--sql",
            "https://good%2enet/a", "https://good.net:/a",
        ]
        for campo in ("fonte", "fonte_gabarito", "fonte_autorizacao"):
            for url in urls:
                with self.subTest(campo=campo, url=url):
                    self.rejeitar(**{campo: url})
        item = fixture()
        item["fonte"] = "https://example.org/prova.pdf#page=2"
        self.assertTrue(validar_lote([item]))

    def test_consistencia_serie_disciplina_e_duplicatas(self):
        self.rejeitar(ano=5)
        self.rejeitar(ano=13)
        self.rejeitar(ano=True)
        self.rejeitar(ano_prova=3000)
        self.rejeitar(disciplina="Química")
        self.rejeitar(numero=-2)
        self.rejeitar(assunto="a"*101)
        self.rejeitar(opcoes=["4","4 "])
        self.rejeitar(opcoes=["4","QUATRO","quatro"])
        self.rejeitar(opcoes=["4"])
        self.rejeitar(pergunta="a\x00b")
        self.rejeitar(status="anulada")  # Campo inesperado não pode ser ignorado.
        with self.assertRaises(LoteInvalido):
            validar_lote([fixture(), fixture()])

    def test_tamanho_da_resposta_individual(self):
        item = fixture()
        item["pergunta"] = "é" * 10000
        item["opcoes"] = [c * 3000 for c in "áéíóúã"]
        item["correta"] = item["opcoes"][0]
        item["motivo"] = "é" * 6000
        with self.assertRaisesRegex(LoteInvalido, "tamanho seguro"):
            validar_lote([item])

    def test_csv_bool_explicito_e_campos_json(self):
        item = fixture()
        item["opcoes"] = json.dumps(item["opcoes"])
        for campo in ("autossuficiente","autorizacao_reproducao","gabarito_confirmado"):
            item[campo] = "true"
        with tempfile.TemporaryDirectory() as d:
            path = pathlib.Path(d) / "synthetic.csv"
            with path.open("w", encoding="utf-8", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=list(item))
                writer.writeheader()
                writer.writerow(item)
            data, from_csv = ler_lote(path)
            self.assertTrue(from_csv)
            self.assertEqual(validar_lote(data, csv_origem=from_csv)[0]["correta"], "4")
            item["autorizacao_reproducao"] = "1"
            with self.assertRaises(LoteInvalido):
                validar_lote([item], csv_origem=True)

    def test_lote_invalido_nao_emite_sql_parcial(self):
        with tempfile.TemporaryDirectory() as d:
            path = pathlib.Path(d) / "lote.json"
            invalido = copy.deepcopy(fixture())
            invalido["numero"] = "teste-2"
            invalido["autorizacao_reproducao"] = False
            path.write_text(json.dumps([fixture(),invalido]), encoding="utf-8")
            r = subprocess.run([sys.executable, str(SCRIPT), str(path)], capture_output=True, text=True)
            self.assertEqual(r.returncode, 1)
            self.assertEqual(r.stdout, "")
            self.assertIn("Item 2",r.stderr)
            self.assertNotIn(invalido["pergunta"],r.stderr)

    def test_json_chaves_duplicadas_e_csv_colunas_duplicadas(self):
        with tempfile.TemporaryDirectory() as d:
            path = pathlib.Path(d) / "lote.json"
            path.write_text('[{"situacao":"anulada","situacao":"valida"}]', encoding="utf-8")
            with self.assertRaisesRegex(LoteInvalido, "repetido"):
                ler_lote(path)
            csv_path = path.with_suffix(".csv")
            csv_path.write_text("situacao,situacao\nanulada,valida\n", encoding="utf-8")
            with self.assertRaisesRegex(LoteInvalido, "repetidas"):
                ler_lote(csv_path)


if __name__ == "__main__":
    unittest.main()
