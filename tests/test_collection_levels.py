import importlib.util
from pathlib import Path
from types import SimpleNamespace
import unittest


ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("prepare_levels", ROOT / "scripts/prepare_collection_levels.py")
levels = importlib.util.module_from_spec(spec)
spec.loader.exec_module(levels)


class Client:
    PatchOperation = SimpleNamespace(ADD="add", REPLACE="replace")

    def __init__(self, collections):
        self.collections = collections
        self.patches = []

    def api_get(self, url, params=None):
        return SimpleNamespace(status_code=200, json=lambda: {
            "_embedded": {"collections": self.collections}, "page": {"totalPages": 1}})

    def api_patch(self, url, operation, path, value):
        self.patches.append((url.rsplit("/", 1)[1], operation, path, value))
        return SimpleNamespace(status_code=200, json=dict)


def collection(name, **metadata):
    return {"uuid": name, "name": name, "metadata": {
        key.replace("_", "."): [{"value": value}] for key, value in metadata.items()}}


class CollectionLevelTests(unittest.TestCase):
    def test_classifies_only_known_names(self):
        self.assertEqual("graduacao", levels.level_for("Enfermagem"))
        self.assertEqual("graduacao-ead", levels.level_for("Letras - Língua Espanhola (EAD)"))
        self.assertEqual("mestrado", levels.level_for("Mestrado em Ciência Animal"))
        self.assertEqual("especializacao", levels.level_for("Esp.Residência Agrária em Extensão Rural"))
        self.assertIsNone(levels.level_for("Relatórios"))
        self.assertIsNone(levels.level_for("Especiarias"))

    def test_simulates_by_default_and_preserves_curated_values(self):
        client = Client([
            collection("Enfermagem"), collection("Relatórios"),
            collection("Medicina", local_collection_level="doutorado"),
            collection("Pessoas", dspace_entity_type="Person"),
        ])
        levels.fill_levels(client, "http://example.test/api")
        self.assertEqual([], client.patches)
        report = levels.fill_levels(client, "http://example.test/api", apply=True)
        self.assertEqual([("Enfermagem", "add", "/metadata/local.collection.level", [{"value": "graduacao"}])], client.patches)
        self.assertEqual({"gravado", "sem nível", "mantido"}, {status for _, _, status in report})


if __name__ == "__main__":
    unittest.main()
