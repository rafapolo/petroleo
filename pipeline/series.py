#!/usr/bin/env python3
"""Séries para a linha do tempo, contadas dos mesmos arquivos que viraram ladrilhos (pipeline/_tmp).

leiloes: blocos arrematados por ano e regime; aves: registros por mês e espécie. Grava em dados/camadas.json
(campo `serie` de cada camada), para o histograma da linha do tempo não precisar ler os ladrilhos.
"""
import json
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
TMP = RAIZ / "pipeline" / "_tmp"


def linhas(nome):
    with open(TMP / f"{nome}.geojsonseq") as f:
        for l in f:
            l = l.strip().lstrip("\x1e")
            if l:
                yield json.loads(l)["properties"]


def main():
    cat_p = RAIZ / "dados" / "camadas.json"
    cat = json.loads(cat_p.read_text())
    por = {c["id"]: c for c in cat["camadas"]}
    anos = Counter((p.get("ano"), p.get("regime")) for p in linhas("leiloes"))
    sem_ano = sum(n for (a, _), n in anos.items() if a is None)
    a0, a1 = min(a for a, _ in anos if a), max(a for a, _ in anos if a)
    por["leiloes"]["serie"] = {"de": a0, "ate": a1, "sem_ano": sem_ano,
                               "regimes": {r: [anos.get((a, r), 0) for a in range(a0, a1 + 1)] for r in ("concessao", "partilha", "cessao")}}
    meses = Counter(p.get("mes") for p in linhas("aves"))
    esp = Counter((p.get("nome"), p.get("mes")) for p in linhas("aves"))
    nomes = sorted({n for n, _ in esp}, key=lambda n: -sum(v for (k, _), v in esp.items() if k == n))
    por["aves"]["serie"] = {"meses": [meses.get(m, 0) for m in range(1, 13)],
                            "especies": {n: [esp.get((n, m), 0) for m in range(1, 13)] for n in nomes}}
    inc = Counter((p["cat"], p["ano"]) for p in linhas("incidentes"))
    i0, i1 = min(a for _, a in inc), max(a for _, a in inc)
    por["incidentes"]["serie"] = {"de": i0, "ate": i1, "cats": {c: [inc.get((c, a), 0) for a in range(i0, i1 + 1)]
                                                               for c in ("parada", "poco", "vazamento", "queda", "pessoas", "fogo", "outro")}}
    cat_p.write_text(json.dumps(cat, ensure_ascii=False, indent=1))
    print(f"leilões {a0}–{a1} ({sem_ano} sem ano); aves por mês {por['aves']['serie']['meses']}")


if __name__ == "__main__":
    main()
