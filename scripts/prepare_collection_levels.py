"""Fill the course level of the collections migrated from the legacy system.

Simulates by default. Only known legacy names and unambiguous prefixes are
classified; existing values are kept and everything else is left for the
library to fill in the collection form.
"""
from __future__ import annotations

import argparse
import os
from pathlib import Path
import re
import sys

from dotenv import load_dotenv
from dspace_rest_client.client import DSpaceClient

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prepare_people_collection import checked, resources  # noqa: E402


FIELD = "local.collection.level"
# On-site undergraduate courses have no marker in their names.
UNDERGRADUATE = {
    "Administração", "Administração Pública", "Agronomia", "Arquitetura e Urbanismo",
    "Ciência da Computação", "Ciências Biológicas", "Educação Física", "Enfermagem",
    "Engenharia de Pesca", "Engenharia de Produção", "Física", "Letras - Língua Portuguesa",
    "Matemática", "Medicina", "Medicina Veterinária", "Pedagogia", "Psicologia", "Química",
    "Serviço Social", "Sistemas da Informação", "Turismo", "Zootecnia",
}


def level_for(name):
    name = name.strip()
    if name in UNDERGRADUATE:
        return "graduacao"
    if re.search(r"\(EaD\)$", name, re.IGNORECASE):
        return "graduacao-ead"
    if name.startswith("Mestrado "):
        return "mestrado"
    if name.startswith("Esp."):
        return "especializacao"
    return None


def fill_levels(client, api_url, apply=False):
    """Return (name, level, status) for every collection that holds works."""
    report = []
    for collection in list(resources(client, f"{api_url}/core/collections", "collections")):
        metadata = collection.get("metadata", {})
        if any(value["value"] == "Person" for value in metadata.get("dspace.entity.type", [])):
            continue
        name = collection["name"]
        current = next((value["value"] for value in metadata.get(FIELD, []) if value["value"]), None)
        level = level_for(name)
        if current:
            report.append((name, current, "mantido"))
        elif level is None:
            report.append((name, "", "sem nível"))
        else:
            if apply:
                checked(client.api_patch(
                    f"{api_url}/core/collections/{collection['uuid']}",
                    client.PatchOperation.REPLACE if FIELD in metadata else client.PatchOperation.ADD,
                    f"/metadata/{FIELD}", [{"value": level}],
                ))
            report.append((name, level, "gravado" if apply else "a gravar"))
    return report


def main():
    parser = argparse.ArgumentParser(description="Preenche o nível das coleções migradas. Sem --apply, apenas simula.")
    parser.add_argument("--env-file", required=True, type=Path, help=".env da migração, com a API e o administrador")
    parser.add_argument("--apply", action="store_true", help="grava os níveis no DSpace")
    args = parser.parse_args()
    load_dotenv(args.env_file.resolve(strict=True), override=True)
    api_url = os.environ["DSPACE_API_URL"].rstrip("/")
    client = DSpaceClient(api_endpoint=api_url, username=os.environ["DSPACE_API_USER"], password=os.environ["DSPACE_API_PASSWORD"])
    if not client.authenticate():
        raise RuntimeError("Falha de autenticação; confira as credenciais do administrador")
    report = fill_levels(client, api_url, args.apply)
    for name, level, status in sorted(report, key=lambda row: (row[2], row[1], row[0])):
        print(f"{status:10} {level:16} {name}")
    print(f"{len(report)} coleções em {api_url}")


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, ValueError, KeyError, OSError) as error:
        raise SystemExit(f"Erro ao preencher níveis: {error}") from error
