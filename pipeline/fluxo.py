#!/usr/bin/env python3
"""Fluxo dos royalties e da participação especial: do mar produtor ao município que recebe.

A ANP publica quanto cada município recebe, mas não de qual campo: o arco sai do centro da produção
de petróleo de 2023 confrontante ao estado do município (média dos poços ponderada pelo volume, em
mar quando o estado produz no mar, senão em terra) e chega à sede municipal. Largura = R$ recebidos.

Janela: os 12 meses de pagamento mais recentes de royalties mais a participação especial
paga no mesmo intervalo. Os 30 maiores ganham arco; todos os municípios viram ponto.

Saída: dados/fluxo.<hash>.geojson e a entrada `fluxo` em dados/camadas.json.
"""
import hashlib, json, math, sys, unicodedata
from pathlib import Path

import polars as pl

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "pipeline"))
from exporta import duck  # noqa: E402

TOP = 30


# royalties por município e mês de pagamento (planilhas mensais da ANP, até o mês corrente); refaz em atualiza.py
ROY = pl.read_parquet(RAIZ / "pipeline" / "_tmp" / "royalties.parquet")
MESES = sorted(ROY["caixa"].unique())[-12:]
INI, FIM = str(MESES[0]), str(pl.Series([MESES[-1]]).dt.month_end()[0])
assert len(MESES) == 12 and (MESES[-1].year - MESES[0].year) * 12 + MESES[-1].month - MESES[0].month == 11, MESES


def roy_sql():
    """(nome sem acento, uf, R$) como VALUES: a soma dos 12 meses vai no próprio SQL."""
    sem = lambda t: "".join(c for c in unicodedata.normalize("NFKD", t) if not unicodedata.combining(c)).upper()
    r = (ROY.filter(pl.col("caixa").is_in(MESES)).with_columns(pl.col("municipio").map_elements(sem, pl.String))
         .group_by("municipio", "uf").agg((pl.col("ate5") + pl.col("excedente")).sum().alias("v")).sort("municipio", "uf"))
    return ", ".join("('{}', '{}', {!r}::DOUBLE)".format(m.replace("'", "''"), uf, v) for m, uf, v in r.iter_rows())


SQL = f"""
WITH sede AS (
  SELECT upper(strip_accents(nome_municipio)) AS nome, sigla_uf AS uf, id_municipio,
         nome_municipio, ST_X(geometria) AS x, ST_Y(geometria) AS y
  FROM br_geobr_mapas.sede_municipal WHERE ano = (SELECT max(ano) FROM br_geobr_mapas.sede_municipal)
),
roy(nome, uf, royalties) AS (VALUES {roy_sql()}),
pe AS (
  SELECT upper(strip_accents(beneficiario)) AS nome, sigla_uf AS uf, sum(valor_brl) AS pe
  FROM br_anp_dados_abertos.participacao_especial_distribuicao
  WHERE tipo_beneficiario = 'municipio' AND data_pagamento BETWEEN DATE '{INI}' AND DATE '{FIM}' GROUP BY 1, 2
),
alias(de, para) AS (VALUES ('MOJI DAS CRUZES', 'MOGI DAS CRUZES'), ('PARATI', 'PARATY'),
  ('TRAJANO DE MORAIS', 'TRAJANO DE MORAES'), ('OLHO D''AGUA DO BORGES', 'OLHO-D''AGUA DO BORGES'), ('QUELUZITA', 'QUELUZITO')),
rec0 AS (
  SELECT coalesce(roy.nome, pe.nome) AS nome, coalesce(roy.uf, pe.uf) AS uf,
         coalesce(royalties, 0) AS royalties, coalesce(pe, 0) AS pe
  FROM roy FULL JOIN pe ON roy.nome = pe.nome AND roy.uf = pe.uf
),
rec AS (SELECT coalesce(alias.para, rec0.nome) AS nome, uf, sum(royalties) AS royalties, sum(pe) AS pe
        FROM rec0 LEFT JOIN alias ON alias.de = rec0.nome GROUP BY 1, 2
)
SELECT rec.*, sede.nome_municipio, sede.id_municipio, sede.x, sede.y
FROM rec LEFT JOIN sede ON sede.nome = rec.nome AND sede.uf = rec.uf
WHERE royalties + pe > 0;
"""

# centro da produção de 2023 por estado e ambiente (ponderado pelo petróleo + gás em boe)
ORIGEM = """
WITH p AS (
  SELECT nome_poco_anp AS poco, any_value(estado) AS estado, any_value(ambiente) AS amb,
         sum(petroleo_bbl_dia) + sum(gas_total_mm3_dia) * 6.29 AS peso
  FROM br_anp_producao.poco_mes WHERE ano = 2023 GROUP BY 1
),
w AS (SELECT POCO, ST_X(geometria) x, ST_Y(geometria) y FROM br_anp_geo.bd_anp_pocos_sirgas)
SELECT estado, amb, sum(x * peso) / sum(peso) AS x, sum(y * peso) / sum(peso) AS y, sum(peso) AS peso
FROM p JOIN w ON w.POCO = p.poco WHERE peso > 0 GROUP BY 1, 2;
"""

UF = {"Acre": "AC", "Alagoas": "AL", "Amapá": "AP", "Amazonas": "AM", "Bahia": "BA", "Ceará": "CE",
      "Espírito Santo": "ES", "Maranhão": "MA", "Minas Gerais": "MG", "Paraná": "PR", "Paraíba": "PB",
      "Pará": "PA", "Pernambuco": "PE", "Piauí": "PI", "Rio Grande do Norte": "RN", "Rio Grande do Sul": "RS",
      "Rio de Janeiro": "RJ", "Santa Catarina": "SC", "Sergipe": "SE", "São Paulo": "SP"}


def rows(sql):
    out = duck(sql, True)
    return json.loads(out[out.index("["):])


def arco(a, b, n=48):
    """Curva quadrática de a até b, dobrando para a esquerda do sentido do voo (bezier simples)."""
    (x0, y0), (x1, y1) = a, b
    dx, dy = x1 - x0, y1 - y0
    d = math.hypot(dx, dy)
    cx, cy = (x0 + x1) / 2 - dy * 0.28, (y0 + y1) / 2 + dx * 0.28
    pts = []
    for i in range(n + 1):
        t = i / n
        pts.append([round((1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x1, 5),
                    round((1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t ** 2 * y1, 5)])
    return pts, d


def main():
    rec = rows(SQL)
    orig = rows(ORIGEM)
    centros = {}
    for o in orig:
        uf = UF.get(o["estado"], o["estado"])
        centros.setdefault(uf, {})[o["amb"]] = (o["x"], o["y"], o["peso"])
    sem_sede = [r for r in rec if r["x"] is None]
    total = sum(r["royalties"] + r["pe"] for r in rec)
    rec = [r for r in rec if r["x"] is not None]
    rec.sort(key=lambda r: -(r["royalties"] + r["pe"]))
    feats = []
    for i, r in enumerate(rec):
        v = r["royalties"] + r["pe"]
        props = {"nome": r["nome_municipio"], "uf": r["uf"], "royalties": round(r["royalties"]),
                 "pe": round(r["pe"]), "total": round(v), "rank": i + 1}
        feats.append({"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(r["x"], 5), round(r["y"], 5)]},
                      "properties": {**props, "k": "destino"}})
        c = centros.get(r["uf"], {})
        o = c.get("mar") or c.get("terra")
        if i < TOP and o:
            pts, _ = arco((o[0], o[1]), (r["x"], r["y"]))
            feats.append({"type": "Feature", "geometry": {"type": "LineString", "coordinates": pts},
                          "properties": {**props, "k": "arco", "origem": "mar" if c.get("mar") else "terra"}})
    for uf, c in centros.items():
        for amb, (x, y, peso) in c.items():
            feats.append({"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(x, 5), round(y, 5)]},
                          "properties": {"k": "origem", "uf": uf, "amb": amb, "peso": round(peso)}})
    gj = {"type": "FeatureCollection", "features": feats}
    txt = json.dumps(gj, ensure_ascii=False, separators=(",", ":"))
    dados = RAIZ / "dados"
    for v in dados.glob("fluxo.*.geojson"):
        v.unlink()
    arq = f"fluxo.{hashlib.sha256(txt.encode()).hexdigest()[:8]}.geojson"
    (dados / arq).write_text(txt)
    top = sum(r["royalties"] + r["pe"] for r in rec[:TOP])
    print(f"{len(rec)} municípios com sede ({len(sem_sede)} sem casar: "
          f"{[(r['nome'], r['uf']) for r in sem_sede[:12]]}); total R$ {total / 1e9:.2f} bi; "
          f"top {TOP} = {top / total:.0%}; {(dados / arq).stat().st_size / 1e3:.0f} KB")
    cat_p = dados / "camadas.json"
    cat = json.loads(cat_p.read_text())
    ent = {"id": "fluxo", "grupo": "dinheiro", "pt": "Royalties e participação especial: para onde vão",
           "en": "Royalties and special participation: where they go", "tipo": "fluxo", "saida": "geojson",
           "arquivo": arq, "n": len(rec), "zmin": 0, "ligada": True, "bytes": (dados / arq).stat().st_size,
           "janela": [INI, FIM], "total": round(total), "top": TOP}
    cat["camadas"] = [c for c in cat["camadas"] if c["id"] != "fluxo"] + [ent]
    if not any(g["id"] == "dinheiro" for g in cat["grupos"]):
        cat["grupos"].insert(1, {"id": "dinheiro", "pt": "Royalties", "en": "Royalties"})
    cat_p.write_text(json.dumps(cat, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
