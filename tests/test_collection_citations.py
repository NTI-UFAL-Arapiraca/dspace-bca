import importlib.util
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest


ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("prepare_citations", ROOT / "scripts/prepare_collection_citations.py")
citations = importlib.util.module_from_spec(spec)
spec.loader.exec_module(citations)
API = "http://example.test/api"


class Client:
    PatchOperation = SimpleNamespace(ADD="add", REPLACE="replace")

    def __init__(self, communities):
        self.communities = communities
        self.patches = []

    def api_get(self, url, params=None):
        parts = url.split("/")
        embedded = ({"collections": self.communities[parts[-2]]} if parts[-1] == "collections" else
                    {"communities": [{"uuid": name, "name": name} for name in self.communities]})
        return SimpleNamespace(status_code=200, json=lambda: {"_embedded": embedded, "page": {"totalPages": 1}})

    def api_patch(self, url, operation, path, value):
        self.patches.append((url.rsplit("/", 1)[1], operation, path, value[0]["value"]))
        return SimpleNamespace(status_code=200, json=dict)


def collection(uuid, name, **metadata):
    return {"uuid": uuid, "name": name, "metadata": {
        key.replace("_", "."): [{"value": value}] for key, value in metadata.items()}}


def row(**values):
    return {column: values.get(column, "") for column in citations.FIELDS}


class CollectionCitationTests(unittest.TestCase):
    def test_same_course_in_two_units_receives_each_units_data(self):
        client = Client({
            "Arapiraca": [collection("a", "Ciências  Biológicas")],
            "Penedo": [collection("p", "Ciências Biológicas")],
        })
        rows = {("Arapiraca", "Ciências Biológicas"): row(cidade="Arapiraca"),
                ("Penedo", "Ciências Biológicas"): row(cidade="Penedo")}
        citations.fill_citations(client, API, rows)
        self.assertEqual([], client.patches)
        citations.fill_citations(client, API, rows, apply=True)
        self.assertEqual([("a", "add", "/metadata/local.citation.place", "Arapiraca"),
                          ("p", "add", "/metadata/local.citation.place", "Penedo")], client.patches)

    def test_keeps_curated_values_and_reports_differences(self):
        client = Client({"Penedo": [
            collection("t", "Turismo", local_citation_degree="Tecnologia", local_citation_place="Penedo"),
            collection("n", "Curso novo"), collection("x", "Pessoas", dspace_entity_type="Person"),
        ]})
        rows = {("Penedo", "Turismo"): row(grau="Bacharelado", cidade="Penedo"),
                ("Penedo", "Extinto"): row(grau="Bacharelado")}
        report = citations.fill_citations(client, API, rows, apply=True)
        self.assertEqual([], client.patches)
        self.assertEqual(["diverge", "mantido", "fora da planilha", "não encontrada"], [entry[3] for entry in report])

    def test_shipped_sheet_is_complete(self):
        rows = citations.read_rows(citations.DEFAULT_CSV)
        self.assertEqual(47, len(rows))
        for identity, values in rows.items():
            self.assertTrue(values["grau"], identity)
            self.assertTrue(values["instituicao"].startswith("Universidade Federal de Alagoas"), identity)

    def test_rejects_repeated_rows_and_missing_columns(self):
        header = "unidade;colecao;grau;curso;instituicao;cidade\n"
        for text in (header + "A;B;;;;\nA;B;;;;\n", "unidade,colecao\nA,B\n"):
            with tempfile.TemporaryDirectory() as directory:
                path = Path(directory) / "sheet.csv"
                path.write_text(text, encoding="utf-8")
                with self.assertRaises(ValueError):
                    citations.read_rows(path)


if __name__ == "__main__":
    unittest.main()
