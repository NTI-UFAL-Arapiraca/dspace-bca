"""Fill the course data that completes references in the collections of works.

Reads citacao-colecoes.csv, reviewed by the library, and simulates by default.
Existing values are kept, blank cells are skipped and collections without a
row are only reported.
"""
from __future__ import annotations

import argparse
import csv
import os
from pathlib import Path
import sys

from dotenv import load_dotenv
from dspace_rest_client.client import DSpaceClient

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prepare_people_collection import checked, resources  # noqa: E402


DEFAULT_CSV = Path(__file__).resolve().with_name("citacao-colecoes.csv")
FIELDS = {
    "grau": "local.citation.degree",
    "curso": "local.citation.program",
    "instituicao": "local.citation.institution",
    "cidade": "local.citation.place",
}


def key(community, collection):
    """Courses repeat across units, so the community is part of the identity."""
    return " ".join(community.split()), " ".join(collection.split())


def read_rows(path):
    with open(path, encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source, delimiter=";")
        missing = {"unidade", "colecao", *FIELDS} - set(reader.fieldnames or [])
        if missing:
            raise ValueError(f"Faltam colunas em {path}: {', '.join(sorted(missing))}; use ponto e vírgula")
        rows = {}
        for row in reader:
            identity = key(row["unidade"] or "", row["colecao"] or "")
            if identity in rows:
                raise ValueError(f"Linha repetida em {path}: {' / '.join(identity)}")
            rows[identity] = {column: (row[column] or "").strip() for column in FIELDS}
        return rows


def current_value(collection, field):
    values = collection.get("metadata", {}).get(field, [])
    return next((value["value"] for value in values if value["value"]), None)


def fill_citations(client, api_url, rows, apply=False):
    """Return (collection, field, value, status) for each value considered."""
    report = []
    found = set()
    for community in list(resources(client, f"{api_url}/core/communities", "communities")):
        url = f"{api_url}/core/communities/{community['uuid']}/collections"
        for collection in list(resources(client, url, "collections")):
            if current_value(collection, "dspace.entity.type") == "Person":
                continue
            identity = key(community["name"], collection["name"])
            label = " / ".join(identity)
            if identity not in rows:
                report.append((label, "", "", "fora da planilha"))
                continue
            found.add(identity)
            for column, field in FIELDS.items():
                value = rows[identity][column]
                current = current_value(collection, field)
                if current:
                    status = "mantido" if value in ("", current) else "diverge"
                    report.append((label, column, current, status))
                elif value:
                    if apply:
                        operation = client.PatchOperation
                        checked(client.api_patch(
                            f"{api_url}/core/collections/{collection['uuid']}",
                            operation.REPLACE if field in collection.get("metadata", {}) else operation.ADD,
                            f"/metadata/{field}", [{"value": value}],
                        ))
                    report.append((label, column, value, "gravado" if apply else "a gravar"))
    report += [(" / ".join(identity), "", "", "não encontrada") for identity in rows if identity not in found]
    return report


def main():
    parser = argparse.ArgumentParser(description="Preenche os dados de referência das coleções. Sem --apply, apenas simula.")
    parser.add_argument("--env-file", required=True, type=Path, help=".env da migração, com a API e o administrador")
    parser.add_argument("--csv", default=DEFAULT_CSV, type=Path, help="planilha conferida pela biblioteca")
    parser.add_argument("--apply", action="store_true", help="grava os valores no DSpace")
    args = parser.parse_args()
    rows = read_rows(args.csv)
    load_dotenv(args.env_file.resolve(strict=True), override=True)
    api_url = os.environ["DSPACE_API_URL"].rstrip("/")
    client = DSpaceClient(api_endpoint=api_url, username=os.environ["DSPACE_API_USER"], password=os.environ["DSPACE_API_PASSWORD"])
    if not client.authenticate():
        raise RuntimeError("Falha de autenticação; confira as credenciais do administrador")
    report = fill_citations(client, api_url, rows, args.apply)
    for label, column, value, status in sorted(report, key=lambda entry: (entry[3], entry[0])):
        print(f"{status:16} {label} {column}: {value}" if column else f"{status:16} {label}")
    print(f"{len(rows)} coleções na planilha; destino {api_url}")


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, ValueError, KeyError, OSError) as error:
        raise SystemExit(f"Erro ao preencher dados de referência: {error}") from error
