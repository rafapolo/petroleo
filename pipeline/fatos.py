#!/usr/bin/env python3
"""Números do tour que a página não carrega inteiros (conferidos em design/achados.md).

Grava dados/fatos.json com: poços por situação, participação do pré-sal em 2023, os 100 poços que mais
produziram em 2023 (com posição, para os anéis da cena 5), quantos produziram, a lâmina média dos FPSOs de
Búzios e a parte dos postos de bandeira branca. O tour lê isso em valores(); o resto ele conta nos dados da página.
"""
import hashlib, json, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "pipeline"))
from exporta import duck  # noqa: E402

SQL = """
WITH p AS (SELECT nome_poco_anp AS poco, sum(petroleo_bbl_dia) b, bool_or(pre_sal) ps FROM br_anp_producao.poco_mes WHERE ano = 2023 GROUP BY 1),
r AS (SELECT *, row_number() OVER (ORDER BY b DESC) n FROM p WHERE b > 0)
SELECT
  (SELECT count(*) FROM br_anp_geo.bd_anp_pocos_sirgas WHERE SITUACAO = 'PRODUZINDO') AS prod,
  (SELECT count(*) FROM br_anp_geo.bd_anp_pocos_sirgas WHERE SITUACAO = 'ABANDONADO PERMANENTEMENTE') AS aband,
  (SELECT count(*) FROM br_anp_geo.bd_anp_pocos_sirgas WHERE BACIA = 'Campos' AND SITUACAO = 'PRODUZINDO') AS prod_campos,
  (SELECT count(*) FROM br_anp_geo.bd_anp_pocos_sirgas WHERE BACIA = 'Campos' AND SITUACAO = 'ABANDONADO PERMANENTEMENTE') AS aband_campos,
  (SELECT min(try_cast(QTD_PROCESSAMENTO_PETROLEO AS DOUBLE)) FROM br_anp_geo.geoanp_unidade_de_producao
     WHERE NOM_INSTALACAO IN ('FPSO Almirante Tamandaré', 'PETROBRAS 80', 'PETROBRAS 82', 'PETROBRAS 83')) AS cap_buzios,
  (SELECT 100 * sum(b) FILTER (WHERE ps) / sum(b) FROM p) AS presal,
  (SELECT 100 * sum(b) FILTER (WHERE n <= 100) / sum(b) FROM r) AS top100,
  (SELECT count(*) FROM r) AS produziram,
  (SELECT avg(try_cast(MED_DISTANCIA_LAMINA AS DOUBLE)) FROM br_anp_geo.geoanp_unidade_de_producao
     WHERE NOM_INSTALACAO IN ('FPSO Almirante Tamandaré', 'PETROBRAS 80', 'PETROBRAS 82', 'PETROBRAS 83')) AS lamina,
  (SELECT 100 * count(*) FILTER (WHERE PRC_DISTRIBUIDORA = 'BANDEIRA BRANCA') / count(*) FROM br_anp_geo.bd_anp_postos_combustiveis) AS branca,
  (SELECT sum(producao_m3) * 6.2898 / 365 / 1e6 FROM br_anp_producao.producao_petroleo_estado WHERE ano = 2025) AS producao,
  (SELECT 100 * sum(valor) FILTER (WHERE id_setor = 90692) / sum(valor) FILTER (WHERE id_setor = 90707)
     FROM br_ibge_pib.contas_nacionais WHERE id_tabela = 1846 AND ano = 2025) AS extrativa,
  (SELECT list(v ORDER BY ano) FROM (SELECT ano, sum(producao_m3) * 6.2898 / (CASE WHEN ano % 4 = 0 THEN 366 ELSE 365 END) / 1e6 v
     FROM br_anp_producao.producao_petroleo_estado WHERE ano BETWEEN 2000 AND 2025 GROUP BY ano)) AS producao_serie,
  (SELECT list([round(ST_X(w.geometria), 5), round(ST_Y(w.geometria), 5)] ORDER BY r.n) FROM r JOIN br_anp_geo.bd_anp_pocos_sirgas w ON w.POCO = r.poco WHERE r.n <= 100) AS top100_pts;
"""


def main():
    out = duck(SQL, True)
    f = json.loads(out[out.index("["):])[0]
    # Maricá: do mesmo arquivo que a camada de fluxo desenha
    fl = json.loads(next((RAIZ / "dados").glob("fluxo.*.geojson")).read_text())
    dest = [x["properties"] for x in fl["features"] if x["properties"].get("k") == "destino"]
    tot = sum(d["total"] for d in dest)
    mar = next(d for d in dest if d["nome"] == "Maricá")
    f["marica"] = 100 * mar["total"] / tot
    f["marica_bi"] = mar["total"] / 1e9
    # leilões: a Rodada Zero (1998) foi concessão com dispensa de licitação, não leilão
    rods = [json.loads(l.strip().lstrip("\x1e"))["properties"] for l in open(RAIZ / "pipeline" / "_tmp" / "leiloes.geojsonseq") if l.strip()]
    leil = [r for r in rods if r["rod"] != "R0"]
    f["blocos_leilao"] = len(leil)
    f["anos_leilao"] = max(r["ano"] for r in leil) - min(r["ano"] for r in leil) + 1
    f["rodada_zero"] = len(rods) - len(leil)
    txt = json.dumps(f, ensure_ascii=False, separators=(",", ":"))
    dados = RAIZ / "dados"
    for v in dados.glob("fatos.*.json"):
        v.unlink()
    arq = f"fatos.{hashlib.sha256(txt.encode()).hexdigest()[:8]}.json"
    (dados / arq).write_text(txt)
    cat_p = dados / "camadas.json"
    cat = json.loads(cat_p.read_text())
    cat["fatos"] = arq
    cat_p.write_text(json.dumps(cat, ensure_ascii=False, indent=1))
    print({k: (round(v, 2) if isinstance(v, float) else v) for k, v in f.items() if k != "top100_pts"}, len(f["top100_pts"]), "pontos")


if __name__ == "__main__":
    main()
