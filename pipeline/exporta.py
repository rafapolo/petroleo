#!/usr/bin/env python3
"""Exporta as camadas do lake (beelink) e gera os ladrilhos.

Para cada camada de camadas.py: o DuckDB do beelink grava FlatGeobuf (ou GeoJSON, nas pequenas),
o rsync traz, e o tippecanoe gera um .pmtiles por camada. Escreve dados/camadas.json com o catálogo
(id, grupo, títulos, arquivo, contagem, extensão) que a página lê.

Uso: python3 pipeline/exporta.py [--so id1,id2] [--sem-baixar]
"""
import hashlib, json, re, subprocess, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from camadas import CAMADAS, GRUPOS, G  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
TMP = RAIZ / "pipeline" / "_tmp"
DADOS = RAIZ / "dados"
REMOTO = "~/scrap_tmp/petroleo"
PRE = "SET enable_progress_bar=false; LOAD spatial; SET geometry_always_xy = true;\n"


def duck(sql: str, json_out=False, timeout=1800) -> str:
    cmd = "~/bin/duckdb -readonly " + ("-json " if json_out else "") + "~/rodado/basedosdados.duckdb"
    r = subprocess.run(["ssh", "beelink", cmd], input=PRE + sql, capture_output=True, text=True, timeout=timeout)
    if r.returncode != 0 or "Error" in r.stderr:
        raise RuntimeError(r.stderr[-2000:])
    return r.stdout


def colunas() -> dict[str, list[str]]:
    out = duck(f"SELECT table_name t, list(column_name) c FROM duckdb_columns() WHERE schema_name='{G}' GROUP BY 1;", True)
    return {r["t"]: r["c"] for r in json.loads(out[out.index("["):])}


def resolve(sql: str, cols: dict) -> str:
    """{nome:tabela:col} -> coluna; '*' escolhe a primeira que existir; 'NULL' fica nulo."""
    cand = {"nome": ["NOME", "NOM_CAMPO", "BLOCO", "COD_BLOCO", "INDICE_BLO", "INDICE_BLOCO", "nome"],
            "bacia": ["NOME_BACIA", "NOM_BACIA", "BACIA", "Bacia"]}

    def troca(m):
        tipo, tab, col = m.groups()
        if col == "NULL":
            return "NULL::VARCHAR"
        if col == "*":
            col = next((c for c in cand[tipo] if c in cols.get(tab, [])), None)
            if not col:
                return "NULL::VARCHAR"
        return f'"{col}"::VARCHAR'
    return re.sub(r"\{(nome|bacia):([a-z0-9_]+):([A-Za-z_*]+)\}", troca, sql)


def exporta(c: dict, cols: dict) -> Path:
    ext = "geojson" if c["saida"] == "geojson" else "geojsonseq"
    drv = "GeoJSON" if ext == "geojson" else "GeoJSONSeq"
    opts = (", LAYER_CREATION_OPTIONS ('COORDINATE_PRECISION=5', 'RFC7946=YES')" if ext == "geojson"
            else ", LAYER_CREATION_OPTIONS ('COORDINATE_PRECISION=6')")
    sql = resolve(c["sql"], cols)
    # válida, sem vazias, e propriedades nulas não ocupam espaço no ladrilho
    q = (f"SELECT * EXCLUDE (geometria), ST_MakeValid(geometria) AS geom FROM ({sql}) "
         f"WHERE geometria IS NOT NULL AND NOT ST_IsEmpty(geometria)")
    dest = f"{REMOTO}/{c['id']}.{ext}"
    subprocess.run(["ssh", "beelink", f"mkdir -p {REMOTO}; rm -f {dest}"], check=True)
    duck(f"COPY ({q}) TO '{dest}' WITH (FORMAT GDAL, DRIVER '{drv}', SRS 'EPSG:4326'{opts});")
    local = TMP / f"{c['id']}.{ext}"
    subprocess.run(["rsync", "-q", f"beelink:{dest.replace('~/', '')}", str(local)], check=True)
    return local


def ladrilhos(c: dict, src: Path) -> Path:
    out = TMP / f"{c['id']}.pmtiles"
    cmd = ["tippecanoe", "-q", "-f", "-o", str(out), "-l", c["id"], "-Z", str(c.get("zmin", 0)),
           "-z", str(c.get("zmax", 12)), "-P",
           "--hilbert", "--generate-ids", *c.get("tc", []), str(src)]
    if c["tipo"] == "poligono" and "--coalesce" not in c.get("tc", []):
        cmd.insert(-1, "--coalesce-densest-as-needed")
    subprocess.run(cmd, check=True)
    return out


def nome_hash(p: Path, ext: str, cid: str) -> str:
    h = hashlib.sha256(p.read_bytes()).hexdigest()[:8]
    return f"{cid}.{h}.{ext}"


def main():
    TMP.mkdir(parents=True, exist_ok=True)
    (DADOS / "tiles").mkdir(parents=True, exist_ok=True)
    so = sys.argv[sys.argv.index("--so") + 1].split(",") if "--so" in sys.argv else None
    cat_p = DADOS / "camadas.json"
    cat_velho = json.loads(cat_p.read_text()) if cat_p.exists() else {}
    antigo = {c["id"]: c for c in cat_velho.get("camadas", [])}
    cols = colunas()
    for c in CAMADAS:
        if so and c["id"] not in so:
            continue
        t0 = time.time()
        ext = "geojson" if c["saida"] == "geojson" else "geojsonseq"
        src = TMP / f"{c['id']}.{ext}"
        if "--sem-baixar" not in sys.argv or not src.exists():
            src = exporta(c, cols)
        if c["saida"] == "geojson":
            gj = json.loads(src.read_text())
            n = len(gj["features"])
            for f in gj["features"]:  # sem nulos: GeoJSON menor e ficha mais limpa
                f["properties"] = {k: v for k, v in f["properties"].items() if v not in (None, "")}
            final = src.with_suffix(".min.geojson")
            final.write_text(json.dumps(gj, ensure_ascii=False, separators=(",", ":")))
            arq = nome_hash(final, "geojson", c["id"])
            alvo = DADOS / arq
        else:
            final = ladrilhos(c, src)
            with open(src, "rb") as fh:
                n = sum(1 for _ in fh)
            arq = "tiles/" + nome_hash(final, "pmtiles", c["id"])
            alvo = DADOS / arq
        for velho in DADOS.glob(("tiles/" if c["saida"] != "geojson" else "") + f"{c['id']}.*"):
            velho.unlink()
        alvo.write_bytes(final.read_bytes())
        antigo[c["id"]] = {k: c[k] for k in ("id", "grupo", "pt", "en", "tipo", "saida", "janela") if k in c} | {
            "arquivo": arq, "n": n, "zmin": c.get("zmin", 0), "ligada": bool(c.get("ligada")),
            "bytes": alvo.stat().st_size}
        print(f"{c['id']:<18} {n:>7} feições  {alvo.stat().st_size / 1e6:6.2f} MB  {time.time() - t0:5.1f}s", flush=True)
    ordem = [c["id"] for c in CAMADAS]
    cat = {**{k: v for k, v in cat_velho.items() if k not in ("grupos", "camadas")},
           "grupos": [{"id": g, "pt": pt, "en": en} for g, pt, en in GRUPOS],
           "camadas": [antigo[i] for i in ordem if i in antigo] + [c for i, c in antigo.items() if i not in ordem]}
    if "dinheiro" in antigo.get("fluxo", {}).get("grupo", ""):
        cat["grupos"].insert(1, {"id": "dinheiro", "pt": "Royalties", "en": "Royalties"})
    cat_p.write_text(json.dumps(cat, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
