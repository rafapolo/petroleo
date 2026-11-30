"""Catálogo das camadas do mapa: uma por tema, sem as duplicatas que a ANP publica com vários nomes.

Cada camada: id, grupo, títulos pt/en, SQL (propriedades curtas + `geometria`), tipo de geometria,
zoom mínimo e o formato de saída. Camada pequena de pontos vai em GeoJSON (carrega inteira, ficha
completa); o resto vira PMTiles (só os ladrilhos à vista, em qualquer zoom).

Escolha entre servidores duplicados (gotcha `camadas_duplicadas` do br_anp_geo): poços em
bd_anp_pocos_sirgas (o cadastro mais recente, 31.348); sísmica nas tabelas bd_anp_dados_tecnicos_*;
leilões com uma tabela por rodada, sem repetir OPC4/OPC5/OPP2/OPP4, que aparecem nos dois servidores.
"""

G = "br_anp_geo"
P = "br_anp_producao"


def ano(col: str) -> str:
    """Ano de data em texto ('11/01/2003' ou '2009-02-17T00:00:00Z'); '00/01/1900' vira nulo."""
    return (f"CAST(NULLIF(year(coalesce(try_strptime(NULLIF({col}, '00/01/1900'), '%d/%m/%Y'), "
            f"try_cast(left({col}, 10) AS DATE))), 1900) AS INTEGER)")


# Rodadas: código da camada -> (rótulo, regime, ano do leilão). Anos conferidos em design/achados.md.
RODADAS = {
    "R0": ("Rodada Zero", "concessao", 1998), "R1": ("1ª Rodada", "concessao", 1999),
    "R2": ("2ª Rodada", "concessao", 2000), "R3": ("3ª Rodada", "concessao", 2001),
    "R4": ("4ª Rodada", "concessao", 2002), "R5": ("5ª Rodada", "concessao", 2003),
    "R6": ("6ª Rodada", "concessao", 2004), "R7": ("7ª Rodada", "concessao", 2005),
    "R9": ("9ª Rodada", "concessao", 2007), "R10": ("10ª Rodada", "concessao", 2008),
    "R11": ("11ª Rodada", "concessao", 2013), "R12": ("12ª Rodada", "concessao", 2013),
    "R13": ("13ª Rodada", "concessao", 2015), "R14": ("14ª Rodada", "concessao", 2017),
    "R15": ("15ª Rodada", "concessao", 2018), "R16": ("16ª Rodada", "concessao", 2019),
    "R17": ("17ª Rodada", "concessao", 2021),
    "P1": ("1ª Rodada de Partilha", "partilha", 2013), "P2": ("2ª Rodada de Partilha", "partilha", 2017),
    "P3": ("3ª Rodada de Partilha", "partilha", 2017), "P4": ("4ª Rodada de Partilha", "partilha", 2018),
    "P5": ("5ª Rodada de Partilha", "partilha", 2018), "P6": ("6ª Rodada de Partilha", "partilha", 2019),
    "CO1": ("Excedentes da Cessão Onerosa", "cessao", 2019),
    "CO2": ("2ª Excedentes da Cessão Onerosa", "cessao", 2021),
    "OPC1": ("Oferta Permanente · Concessão 1º ciclo", "concessao", 2019),
    "OPC2": ("Oferta Permanente · Concessão 2º ciclo", "concessao", 2020),
    "OPC3": ("Oferta Permanente · Concessão 3º ciclo", "concessao", 2022),
    "OPC4": ("Oferta Permanente · Concessão 4º ciclo", "concessao", 2023),
    "OPC5": ("Oferta Permanente · Concessão 5º ciclo", "concessao", 2025),
    "OPC6": ("Oferta Permanente · Concessão 6º ciclo", "concessao", 2026),
    "OPP1": ("Oferta Permanente · Partilha 1º ciclo", "partilha", 2022),
    "OPP2": ("Oferta Permanente · Partilha 2º ciclo", "partilha", 2023),
    "OPP3": ("Oferta Permanente · Partilha 3º ciclo", "partilha", 2025),
    "OPP4": ("Oferta Permanente · Partilha 4º ciclo", "partilha", 2026),
}
_FONTES_LEILAO = (
    [(f"R{n}", f"bd_anp_blocos_arrematados_r{n}", "COD_BLOCO", "BACIA") for n in range(5)]
    + [(f"R{n}", f"bd_anp_blcs_arrm_r{n}_sirgas", "*", "*") for n in (5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17)]
    + [(f"P{n}", f"bd_anp_blocos_arrematados_partilha_{n}", "NULL", "NULL") for n in range(1, 7)]
    + [("CO1", "bd_anp_blcs_arrm_cessao_onerosa1", "NOM_CAMPO", "NOM_BACIA"),
       ("CO2", "bd_anp_blcs_arrm_cessao_onerosa2", "NOM_CAMPO", "NOM_BACIA")]
    + [(f"OPC{n}", f"bd_anp_blcs_arrm_opc{n}", "*", "*") for n in range(1, 6)]
    + [("OPC6", "geoanp_blocos_arrematados_opc_6deg_ciclo", "NOME", "NOME_BACIA"),
       ("OPP1", "bd_anp_blcs_arrm_opp1", "*", "*"), ("OPP2", "bd_anp_blcs_arrm_opp2", "*", "*"),
       ("OPP3", "geoanp_blocos_arrematados_opp_3deg_ciclo", "*", "*"), ("OPP4", "bd_anp_blcs_arr_opp4", "*", "*")]
)


def _leiloes() -> str:
    partes = []
    for cod, tab, nome, bacia in _FONTES_LEILAO:
        rot, regime, a = RODADAS[cod]
        # "*": colunas variam; o nome e a bacia saem do primeiro campo que existir (resolvido em exporta.py)
        partes.append(f"SELECT '{cod}' AS rod, '{rot}' AS rotulo, '{regime}' AS regime, "
                      f"{a if a else 'NULL'}::INTEGER AS ano, {{nome:{tab}:{nome}}} AS nome, "
                      f"{{bacia:{tab}:{bacia}}} AS bacia, geometria FROM {G}.{tab}")
    return "\nUNION ALL ".join(partes)


DUTOS = f"""
SELECT 'gas_transporte' AS classe, DUTO AS nome, OPERADOR AS operador, try_cast(EXTENS_KM AS DOUBLE) AS km,
       try_cast(DIAM_POL AS DOUBLE) AS pol, FLUIDO AS fluido, geometria FROM {G}.geoanp_gasodutos_de_transporte
UNION ALL SELECT 'gas_escoamento', NOME_DUTO, NOME_OPER, NULL, NULL, 'GÁS NATURAL', geometria FROM {G}.geoanp_gasodutos_de_escoamento
UNION ALL SELECT 'oleo_transporte', NOME, OPERADOR, try_cast(EXTENSAOKM AS DOUBLE), try_cast(DIAM_POL AS DOUBLE), FLUIDO, geometria FROM {G}.geoanp_oleodutos_de_transporte
UNION ALL SELECT 'oleo_transferencia', NOME, OPERADOR, try_cast(EXTENSAOKM AS DOUBLE), try_cast(DIAM_POL AS DOUBLE), FLUIDO, geometria FROM {G}.geoanp_oleodutos_de_transferencia
UNION ALL SELECT 'oleo_escoamento', DUTO, NULL, try_cast(EXTENS_KM AS DOUBLE), try_cast(DIAM_POL AS DOUBLE), FLUIDO, geometria FROM {G}.geoanp_oleodutos_de_escoamento
"""

# fsum e ORDER BY: a mesma entrada dá o mesmo arquivo (soma em paralelo variava 1 barril e trocava o hash)
# Produção acumulada por poço, 2005-07 a 2023-12 (média diária do mês × dias; gotcha vazao_diaria_media_do_mes)
PROD_POCO = f"""
SELECT nome_poco_anp AS poco,
       fsum(petroleo_bbl_dia * day(last_day(make_date(ano, mes, 1)))) AS bbl,
       fsum(gas_total_mm3_dia * day(last_day(make_date(ano, mes, 1)))) AS gas_mm3,
       max(make_date(ano, mes, 1)) FILTER (WHERE petroleo_bbl_dia > 0 OR gas_total_mm3_dia > 0) AS ultimo
FROM {P}.poco_mes WHERE (ano > 2005 OR mes >= 7) GROUP BY 1
"""
# Produção de 2023 por campo (bbl/dia médio do ano)
PROD_CAMPO = f"""
SELECT upper(trim(campo)) AS campo, fsum(petroleo_bbl_dia) / 12 AS bbl_dia_2023,
       fsum(gas_total_mm3_dia) / 12 AS gas_mm3_dia_2023, bool_or(pre_sal) AS pre_sal
FROM {P}.poco_mes WHERE ano = 2023 GROUP BY 1
"""

CAMADAS = [
    # ── base ──
    dict(id="batimetria", grupo="base", pt="Batimetria", en="Bathymetry", tipo="poligono", saida="pmtiles",
         zmin=0, zmax=7, ligada=True,
         sql=f"SELECT abs(try_cast(regexp_extract(PROFUNDIDA, 'a (-?[0-9]+)', 1) AS INTEGER)) AS prof, geometria "
             f"FROM {G}.basemap_batimetria_sirgas2000",  # '-3250 a -3500 m' -> 3500 (fundo da faixa)
         tc=["--coalesce", "--simplification=4", "--no-tiny-polygon-reduction", "-y", "prof"]),
    dict(id="uf", grupo="base", pt="Estados", en="States", tipo="poligono", saida="pmtiles", zmin=0, zmax=10,
         ligada=True, sql="SELECT sigla_uf AS uf, geometria FROM br_geobr_mapas.uf",
         tc=["--simplification=2", "--detect-shared-borders"]),
    # municípios: contorno (k='a') e nome na sede municipal (k='p'), num só ladrilho; desligada por padrão
    dict(id="municipios", grupo="base", pt="Municípios", en="Municipalities", tipo="poligono", saida="pmtiles", zmin=4, zmax=10,
         sql="WITH d AS (SELECT id_municipio, nome, capital_uf FROM br_bd_diretorios_brasil.municipio), "
             "s AS (SELECT id_municipio, geometria FROM br_geobr_mapas.sede_municipal WHERE ano = (SELECT max(ano) FROM br_geobr_mapas.sede_municipal)) "
             "SELECT d.nome, m.sigla_uf AS uf, 'a' AS k, NULL::INTEGER AS cap, m.geometria FROM br_geobr_mapas.municipio m JOIN d USING (id_municipio) "
             "UNION ALL SELECT d.nome, m.sigla_uf, 'p', CASE WHEN d.capital_uf = 1 THEN 1 END, coalesce(s.geometria, ST_PointOnSurface(m.geometria)) "
             "FROM br_geobr_mapas.municipio m JOIN d USING (id_municipio) LEFT JOIN s USING (id_municipio)",
         tc=["--simplification=4", "--detect-shared-borders", "-r1"]),
    # ── exploração e produção ──
    dict(id="bacias", grupo="ep", pt="Bacias sedimentares", en="Sedimentary basins", tipo="poligono",
         saida="pmtiles", zmin=0, zmax=10, ligada=True,
         sql=f"SELECT NOME_BACIA AS nome, SITUACAO AS situacao, round(AREA_KM2) AS km2, geometria FROM {G}.bd_anp_bacias_sedimentares_sirgas"),
    dict(id="presal", grupo="ep", pt="Polígono do pré-sal", en="Pre-salt polygon", tipo="poligono",
         saida="geojson", zmin=0,
         sql=f"SELECT 'Polígono do pré-sal' AS nome, geometria FROM {G}.bd_anp_poligono_presal_plsirgas"),
    dict(id="setores", grupo="ep", pt="Setores", en="Sectors", tipo="poligono", saida="pmtiles", zmin=3, zmax=10,
         sql=f"SELECT NOME_SETOR AS nome, BACIA AS bacia, AMBIENTE AS ambiente, geometria FROM {G}.bd_anp_setores_maritimos "
             f"UNION ALL SELECT NOME_SETOR, BACIA, AMBIENTE, geometria FROM {G}.bd_anp_setores_terra"),
    dict(id="blocos", grupo="ep", pt="Blocos sob contrato", en="Blocks under contract", tipo="poligono",
         saida="pmtiles", zmin=2, zmax=11,
         sql=f"SELECT NOM_BLOCO AS nome, NOM_BACIA AS bacia, OPERADOR_C AS operador, RODADA AS rodada, "
             f"{ano('DAT_ASSINA')} AS ano, AMBIENTE AS ambiente, geometria FROM {G}.bd_anp_blocos_exploratorios_sirgas"),
    dict(id="pad", grupo="ep", pt="Planos de avaliação de descobertas", en="Discovery appraisal plans",
         tipo="poligono", saida="pmtiles", zmin=3, zmax=11,
         sql=f"SELECT NOME_PAD AS nome, NOM_BACIA AS bacia, {ano('DAT_INICIO')} AS ano, geometria FROM {G}.geoanp_pad"),
    dict(id="campos", grupo="ep", pt="Campos de produção", en="Production fields", tipo="poligono",
         saida="pmtiles", zmin=0, zmax=12,
         sql=f"""WITH p AS ({PROD_CAMPO})
SELECT c.NOM_CAMPO AS nome, c.NOM_BACIA AS bacia, c.OPERADOR_C AS operador, c.ETAPA AS etapa,
       c.FLUIDO_PRI AS fluido, c.AMBIENTE AS ambiente, {ano('c.DAT_DESCOB')} AS descoberta,
       {ano('c.DAT_INICIO')} AS inicio, round(p.bbl_dia_2023) AS bbl_dia, round(p.gas_mm3_dia_2023) AS gas_dia,
       coalesce(p.pre_sal, false) AS pre_sal, c.geometria
FROM {G}.bd_anp_campos_producao_sirgas c LEFT JOIN p ON p.campo = upper(trim(c.NOM_CAMPO)) ORDER BY c.NOM_CAMPO, ST_AsText(c.geometria)""",
         tc=["--no-tiny-polygon-reduction"]),
    dict(id="campos_devolvidos", grupo="ep", pt="Campos devolvidos", en="Relinquished fields", tipo="poligono",
         saida="pmtiles", zmin=3, zmax=11,
         sql=f"SELECT NOM_CAMPO AS nome, BACIA AS bacia, OPERADORA AS operador, {ano('DESCOBERTA')} AS descoberta, geometria FROM {G}.geoanp_campos_de_producao_devolvidos"),
    dict(id="pocos", grupo="ep", pt="Poços", en="Wells", tipo="ponto", saida="pmtiles", zmin=0, zmax=12, ligada=True,
         sql=f"""WITH p AS ({PROD_POCO})
SELECT w.POCO AS nome, w.OPERADOR AS operador, w.CAMPO AS campo, w.BACIA AS bacia, w.TERRA_MAR AS tm,
       w.TIPO AS tipo, w.CATEGORIA AS categoria, w.SITUACAO AS situacao, {ano('w.INICIO')} AS ano,
       try_cast(w.PROF_MEDID AS DOUBLE)::INTEGER AS prof, try_cast(w.LAMINA_DAG AS DOUBLE)::INTEGER AS lamina,
       round(p.bbl) AS bbl, round(p.gas_mm3) AS gas, year(p.ultimo) AS ultimo, w.geometria
FROM {G}.bd_anp_pocos_sirgas w LEFT JOIN p ON p.poco = w.POCO ORDER BY w.POCO, ST_AsText(w.geometria)""",
         tc=["-r1", "--drop-densest-as-needed", "--order-descending-by=bbl"]),
    dict(id="plataformas", grupo="ep", pt="Plataformas e unidades de produção", en="Production units",
         tipo="ponto", saida="geojson", zmin=0, ligada=True,
         sql=f"SELECT NOM_INSTALACAO AS nome, DESC_TIPO_UEP AS tipo, NOM_FANTASIA AS operador, NOM_PROPRIETARIO AS dono, "
             f"try_cast(MED_DISTANCIA_LAMINA AS INTEGER) AS lamina, try_cast(QTD_PROCESSAMENTO_PETROLEO AS DOUBLE) AS bbl_dia, "
             f"try_cast(QTD_PROCESSAMENTO_GAS AS DOUBLE) AS gas_dia, {ano('DAT_INICIO_VIGENCIA')} AS ano, "
             f"DESC_ATENDIMENTOS AS campos, geometria FROM {G}.geoanp_unidade_de_producao"),
    # ── leilões ──
    dict(id="leiloes", grupo="leiloes", pt="Blocos concedidos e arrematados, 1998–hoje", en="Granted and awarded blocks, 1998–today",
         tipo="poligono", saida="pmtiles", zmin=0, zmax=11, sql=_leiloes(), tc=["--no-tiny-polygon-reduction"]),
    dict(id="oferta", grupo="leiloes", pt="Áreas em oferta e em estudo", en="Areas on offer or under study",
         tipo="poligono", saida="pmtiles", zmin=0, zmax=11,
         sql=f"SELECT NOME AS nome, NOME_BACIA AS bacia, 'Oferta Permanente · concessão' AS situacao, geometria FROM {G}.geoanp_opc_blocos_em_oferta "
             f"UNION ALL SELECT NOME, BACIA, 'Audiência pública · partilha', geometria FROM {G}.geoanp_blocos_em_audiencia_publica_oferta_permanente_de_partilha "
             f"UNION ALL SELECT NOME, NOME_BACIA, 'Em estudo', geometria FROM {G}.geoanp_blocos_em_estudo_oferta_permanente "
             f"UNION ALL SELECT nome, Bacia, 'Acumulação marginal em estudo', geometria FROM {G}.geoanp_opc_areas_am_em_estudo"),
    dict(id="devolvidos", grupo="leiloes", pt="Blocos devolvidos", en="Relinquished blocks", tipo="poligono",
         saida="pmtiles", zmin=2, zmax=11,
         sql=f"SELECT BLOCO AS nome, BACIA AS bacia, OPERADORA AS operador, RODADA AS rodada, geometria FROM {G}.geoanp_blocos_exploratorios_devolvidos"),
    dict(id="judicializados", grupo="leiloes", pt="Blocos judicializados", en="Blocks under litigation",
         tipo="poligono", saida="geojson", zmin=0,
         sql=f"SELECT BLOCO AS nome, BACIA AS bacia, RODADA AS rodada, TIPO_SUSPENSAO AS suspensao, geometria FROM {G}.geoanp_blocos_judicializados"),
    # ── escoamento e transporte ──
    dict(id="dutos", grupo="infra", pt="Gasodutos e oleodutos", en="Gas and oil pipelines", tipo="linha",
         saida="pmtiles", zmin=0, zmax=12, ligada=True, sql=DUTOS, tc=["--simplification=3"]),
    dict(id="terminais_liq", grupo="infra", pt="Terminais de líquidos", en="Liquid terminals", tipo="ponto",
         saida="geojson", zmin=0,
         sql=f"SELECT TERMINAL AS nome, EMPRESA AS empresa, MUNICIPIO AS municipio, ESTADO AS uf, try_cast(CAP_M3 AS DOUBLE) AS m3, TIPO AS tipo, geometria FROM {G}.bd_anp_terminaisliq"),
    dict(id="terminais_gnl", grupo="infra", pt="Terminais de GNL", en="LNG terminals", tipo="ponto", saida="geojson",
         zmin=0, sql=f"SELECT NOME AS nome, RAZAO_SOCI AS empresa, MUNICIPIO AS municipio, UF AS uf, SITUACAO_A AS situacao, CAPACIDADE AS capacidade, geometria FROM {G}.geoanp_terminais_gnl"),
    # ── refino e processamento ──
    dict(id="refinarias", grupo="refino", pt="Refinarias", en="Refineries", tipo="ponto", saida="geojson", zmin=0,
         ligada=True, sql=f"SELECT NOME AS nome, SIGLA AS sigla, EMPRESA AS empresa, MUNICIPIO AS municipio, UF AS uf, try_cast(CAPAC_BPD AS DOUBLE) AS bpd, geometria FROM {G}.geoanp_refinarias"),
    dict(id="upgn", grupo="refino", pt="Unidades de processamento de gás", en="Gas processing units", tipo="ponto",
         saida="geojson", ligada=True, zmin=0, sql=f"SELECT NOME AS nome, TITULARIDA AS empresa, MUNICIPIO AS municipio, ESTADO AS uf, TIPO AS tipo, geometria FROM {G}.geoanp_unidade_de_processamento_de_gas_natural"),
    dict(id="ppgn", grupo="refino", pt="Polos de processamento de gás", en="Gas processing hubs", tipo="ponto",
         saida="geojson", ligada=True, zmin=0, sql=f"SELECT POLO AS nome, EMPRESA AS empresa, MUNICIPIO AS municipio, UF AS uf, geometria FROM {G}.bd_anp_ppgn"),
    dict(id="petroquimicas", grupo="refino", pt="Centrais petroquímicas", en="Petrochemical plants", tipo="ponto",
         saida="geojson", ligada=True, zmin=0, sql=f"SELECT EMPRESA AS nome, MUNICIPIO AS municipio, UF AS uf, geometria FROM {G}.geoanp_centrais_petroquimicas"),
    dict(id="formuladores", grupo="refino", pt="Formuladores de combustíveis", en="Fuel blenders", tipo="ponto",
         saida="geojson", ligada=True, zmin=0, sql=f"SELECT EMPRESA AS nome, MUNICIPIO AS municipio, UF AS uf, geometria FROM {G}.geoanp_formuladores_de_combustiveis"),
    dict(id="solventes", grupo="refino", pt="Produtores de solventes", en="Solvent producers", tipo="ponto",
         saida="geojson", ligada=True, zmin=0, sql=f"SELECT EMPRESA AS nome, MUNICIPIO AS municipio, UF AS uf, geometria FROM {G}.bd_anp_produtores_de_solventes"),
    # ── biocombustíveis ──
    dict(id="etanol", grupo="bio", pt="Usinas de etanol", en="Ethanol plants", tipo="ponto", saida="geojson", zmin=0,
         sql=f"SELECT NOME_USINA AS nome, EMPRESA AS empresa, MUNICIPIO AS municipio, UF AS uf, MAT_PRIMA AS materia, try_cast(CPH_M3_DIA AS DOUBLE) AS m3_dia, geometria FROM {G}.geoanp_usinas_de_etanol"),
    dict(id="biodiesel", grupo="bio", pt="Usinas de biodiesel", en="Biodiesel plants", tipo="ponto", saida="geojson",
         zmin=0, sql=f"SELECT NOME_USINA AS nome, EMPRESA AS empresa, MUNICIPIO AS municipio, UF AS uf, try_cast(CAP_M3_DIA AS DOUBLE) AS m3_dia, geometria FROM {G}.geoanp_usinas_de_biodiesel"),
    dict(id="biometano", grupo="bio", pt="Usinas de biometano", en="Biomethane plants", tipo="ponto", saida="geojson",
         zmin=0, sql=f"SELECT EMPRESA AS nome, MUNICIPIO AS municipio, UF AS uf, MAT_PRIMA AS materia, try_cast(CP_NM3_DIA AS DOUBLE) AS m3_dia, geometria FROM {G}.geoanp_usinas_de_biometano"),
    # ── aves marinhas (GBIF) ──
    dict(id="aves", grupo="aves", pt="Aves marinhas migratórias", en="Migratory seabirds", tipo="ponto", saida="pmtiles",
         zmin=0, zmax=11,
         sql="SELECT nome_popular AS nome, especie, mes, ano, coalesce(individuos, 1) AS n, "
             "CASE WHEN basis_of_record = 'HUMAN_OBSERVATION' THEN 'observacao' WHEN basis_of_record IN ('PRESERVED_SPECIMEN', 'MATERIAL_SAMPLE') THEN 'colecao' ELSE 'outro' END AS origem, "
             "conjunto, geometria FROM br_gbif_aves_marinhas.ocorrencias WHERE mes IS NOT NULL",
         tc=["-r1", "--drop-densest-as-needed"]),
    # ── abastecimento ──
    dict(id="postos", grupo="abast", pt="Postos e revendas", en="Fuel stations", tipo="ponto", saida="pmtiles",
         zmin=4, zmax=13,
         # sem CNPJ/CPF, telefone e e-mail: a ficha mostra o posto, não o dono
         sql=f"SELECT coalesce(NULLIF(NOME_REDUZIDO, ''), NOME) AS nome, PRC_DISTRIBUIDORA AS bandeira, TIPO_DE_INSTALACAO AS tipo, "
             f"MUNICIPIO AS municipio, UF AS uf, geometria FROM {G}.bd_anp_postos_combustiveis WHERE NOT ST_IsEmpty(geometria)",
         tc=["-r1", "--drop-densest-as-needed"]),
]

GRUPOS = [
    ("ep", "Exploração e produção", "Exploration & production"),
    ("leiloes", "Leilões", "Licensing rounds"),
    ("infra", "Escoamento e transporte", "Transport"),
    ("refino", "Refino e processamento", "Refining & processing"),
    ("bio", "Biocombustíveis", "Biofuels"),
    ("aves", "Vida marinha", "Marine life"),
    ("abast", "Abastecimento", "Retail"),
    ("base", "Base", "Base"),
]
