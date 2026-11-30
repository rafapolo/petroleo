#!/usr/bin/env python3
"""Atualiza o que o mapa usa: baixa todas as fontes, compara com o lake e troca só o que passou na conferência.

A coleta é a do repositório rodado (RODADO, padrão ~/Projetos/rodado), que fica fora daqui. Cada raspador roda
com uma trava (`trava`): todo caminho do lake vira staging e o comando que ainda aponte para o lake é recusado.
Depois o gate do rodado compara, guarda o histórico e promove.

  python3 pipeline/atualiza.py baixa [geo|tabelas|pe|aves ...]   coleta -> staging (nada muda no lake)
  python3 pipeline/atualiza.py compara                           tira do staging o que é igual; mostra o resto
  python3 pipeline/atualiza.py promove                           troca no lake só as tabelas sem problema
  python3 pipeline/atualiza.py refaz                             camadas, fluxo, séries e fatos; diz o que mudou

Sem `--conformar`, `--aceitar-encolher` ou `--aceitar-salto`: tabela reprovada fica como está e vai para o
registro de tasks/atualizar-dados.md, para decidir à mão.
"""
import importlib.util, inspect, json, os, re, subprocess, sys, time
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
RODADO = Path(os.environ.get("RODADO", Path.home() / "Projetos" / "rodado"))
SCRAP = RODADO / "scripts" / "scrap"
LOCAL = Path.home() / "scrap_tmp" / "petroleo_frescor"
STG = "~/scrap_tmp/staging/"
CONJ = {"geo": ["br_anp_geo"], "tabelas": ["br_anp_dados_abertos", "br_anp_producao"],
        "pe": ["br_anp_dados_abertos"], "aves": ["br_gbif_aves_marinhas"]}
TODOS = ["br_anp_geo", "br_anp_dados_abertos", "br_anp_producao", "br_gbif_aves_marinhas"]
# coluna que é carimbo de carga, não dado: fora da comparação (regra --ignora do lake)
IGNORA = {"br_anp_geo.sisroc_well_view2": {"data_inclusao"}, "br_anp_geo.sisroc_well_view_geoanp": {"data_inclusao"}}
_run = subprocess.run


def ssh(cmd, entrada=None):
    r = _run(["ssh", "beelink", cmd], input=entrada, capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(f"{cmd[:90]}: {r.stderr.strip()[-600:]}")
    return r.stdout


def duck(sql):
    out = ssh("~/bin/duckdb -json", "SET enable_progress_bar=false; LOAD spatial;\n" + sql)
    i = out.find("[{")
    return json.loads(out[i:]) if i >= 0 else []


def desvia(x):
    if isinstance(x, (list, tuple)):
        return type(x)(desvia(i) for i in x)
    if not isinstance(x, str):
        return x
    return (x.replace("~/rodado/", STG).replace("/home/polo/rodado/", "/home/polo/scrap_tmp/staging/")
             .replace("beelink:rodado/", "beelink:scrap_tmp/staging/"))


def trava(args, *p, **k):
    args = desvia(args)
    if isinstance(k.get("input"), str):
        k["input"] = desvia(k["input"])
    txt = " ".join(map(str, args)) if isinstance(args, (list, tuple)) else str(args)
    if re.search(r"(?<![\w-])rodado/|basedosdados\.duckdb", txt + "\n" + str(k.get("input") or "")):
        raise RuntimeError(f"recusado, aponta para o lake: {txt[:200]}")
    return _run(args, *p, **k)


def modulo(nome, tmp):
    sys.path.insert(0, str(SCRAP))
    spec = importlib.util.spec_from_file_location(nome, SCRAP / f"{nome}.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    subprocess.run = trava  # vale para o processo inteiro: cada coleta roda no seu
    for c in ("check_call", "check_output", "call"):
        setattr(subprocess, c, lambda *a, **k: (_ for _ in ()).throw(RuntimeError("só subprocess.run passa pela trava")))
    tmp.mkdir(parents=True, exist_ok=True)
    if hasattr(m, "TMP"):
        m.TMP = tmp
    sys.argv = [nome]
    return m


def limpa(ds):
    """Zera o staging do conjunto, só se foi esta tarefa que o criou."""
    ssh(f"cd {STG}; if [ -e {ds} ] && [ ! -e {ds}/.petroleo ]; then echo 'staging {ds} de outra sessão' >&2; exit 9; fi; "
        f"rm -rf {ds}; mkdir -p {ds}; touch {ds}/.petroleo")


def coleta(q, dia):
    tmp = LOCAL / dia / q
    if q == "geo":
        m = modulo("anp_geo", tmp)
        m.main()
        m.publica()
        erros = {t: v.get("erro") for t, v in json.loads((tmp / "manifesto.json").read_text()).items() if v.get("erro")}
        print("camadas com erro na fonte:", json.dumps(erros, ensure_ascii=False, indent=1))
    elif q == "aves":
        m = modulo("gbif_aves_marinhas", tmp)
        m.main()
        m.publica()
    elif q == "pe":
        m = modulo("anp_pe_distribuicao", tmp)
        m.main()
    elif q == "tabelas":
        m = modulo("anp_dados_abertos", tmp)
        m.DA, m.OUT = tmp / "da", tmp / "saida"
        falhos, arquivos = set(), m.lista()
        for g, rel, u in arquivos:
            dest = m.DA / g / rel
            if dest.exists() and dest.stat().st_size:
                continue
            dest.parent.mkdir(parents=True, exist_ok=True)
            try:
                dest.write_bytes(m.pega(u))
            except SystemExit:
                falhos.add(g)
                print(f"FALHOU arquivo {g}/{rel}")
            time.sleep(1.5)
        for nome, f in m.TABELAS.items():
            src = inspect.getsource(f)
            grupos = set(re.findall(r'arqs\("(\w+)"', src)) | ({"pg"} if "pg_" in src or "junta_pg" in src else set())
            if grupos & falhos:
                print(f"PULADA {nome}: faltou arquivo de {grupos & falhos}")  # meia tabela não vai para o staging
                continue
            try:
                f()
            except BaseException as e:  # noqa: BLE001
                print(f"FALHOU tabela {nome}: {type(e).__name__} {str(e)[:300]}")


def baixa(qs):
    dia = time.strftime("%Y-%m-%d")
    for ds in sorted({d for q in qs for d in CONJ[q]}):
        limpa(ds)
    ssh("touch ~/scrap_tmp/petroleo_inicio")
    ruim = 0
    for q in qs:  # um processo por coleta: a trava troca subprocess.run
        ruim |= _run([sys.executable, "-u", __file__, "_coleta", q, dia]).returncode
    mexidos = ssh("find ~/rodado/br_anp_geo ~/rodado/br_anp_dados_abertos ~/rodado/br_anp_producao ~/rodado/br_gbif_aves_marinhas "
                  "-newer ~/scrap_tmp/petroleo_inicio -name '*.parquet' | head").split()
    print("parquet do lake mexido durante a coleta:", mexidos or "nenhum")
    return ruim


def compara():
    """Apaga do staging a tabela igual à do lake (conjunto de linhas, geometria em WKB) e roda o gate no resto."""
    for ds in TODOS:
        for t in ssh(f"cd {STG}{ds} 2>/dev/null && ls -d */ 2>/dev/null | tr -d / || true").split():
            novo, velho = f"{STG}{ds}/{t}/data.parquet", f"~/rodado/{ds}/{t}/data.parquet"
            if "sim" not in ssh(f"[ -e {velho} ] && echo sim || echo nao"):
                print(f"NOVA  {ds}.{t}")
                continue
            d = lambda f: [(c["column_name"], c["column_type"]) for c in duck(f"DESCRIBE SELECT * FROM read_parquet('{f}')")]
            cols, cv = d(novo), d(velho)
            if cols != cv:
                print(f"SCHEMA {ds}.{t}: {sorted(set(cols) ^ set(cv))[:6]}")
                continue
            sel = ", ".join(f'ST_AsWKB("{c}")::BLOB AS "{c}"' if "GEOMETRY" in ty else f'"{c}"' for c, ty in cols
                            if c not in IGNORA.get(f"{ds}.{t}", ()))
            a, b = (f"(SELECT {sel} FROM read_parquet('{f}'))" for f in (novo, velho))
            r = duck(f"SELECT (SELECT count(*) FROM (FROM {a} EXCEPT ALL FROM {b})) entram, "
                     f"(SELECT count(*) FROM (FROM {b} EXCEPT ALL FROM {a})) saem, (SELECT count(*) FROM {b}) n")[0]
            if r["entram"] == r["saem"] == 0:
                ssh(f"rm -rf {STG}{ds}/{t}")
                print(f"IGUAL {ds}.{t}")
            else:
                print(f"MUDOU {ds}.{t}: +{r['entram']} -{r['saem']} (tinha {r['n']})", flush=True)
    return gate([])


def gate(extra):
    rc = 0
    for ds in TODOS:
        if ssh(f"cd {STG}{ds} 2>/dev/null && ls -d */ 2>/dev/null || true").strip():
            rc |= _run([sys.executable, "-u", str(SCRAP / "atualiza_fonte.py"), "petroleo", "--sem-rodar", "--dataset", ds, *extra], cwd=SCRAP).returncode
    return rc


def refaz():
    cat = RAIZ / "dados" / "camadas.json"
    _run([sys.executable, str(SCRAP / "anp_royalties_beneficiario.py"), str(RAIZ / "pipeline" / "_tmp" / "royalties.parquet")], check=True)
    _run([sys.executable, str(SCRAP / "anp_producao_campo.py"), str(RAIZ / "pipeline" / "_tmp" / "producao_campo.parquet")], check=True)
    antes = {c["id"]: c for c in json.loads(cat.read_text())["camadas"]}
    for s in ("exporta", "fluxo", "series", "fatos"):
        _run([sys.executable, str(RAIZ / "pipeline" / f"{s}.py")], check=True)
    depois = {c["id"]: c for c in json.loads(cat.read_text())["camadas"]}
    print("\n| camada | antes | depois |\n|---|--:|--:|")
    for i, c in depois.items():
        a = antes.get(i, {})
        if a.get("n") != c["n"] or a.get("arquivo") != c["arquivo"]:
            print(f"| {i} | {a.get('n')} | {c['n']}{' (conteúdo)' if a.get('n') == c['n'] else ''} |")


if __name__ == "__main__":
    op, resto = (sys.argv[1] if len(sys.argv) > 1 else ""), sys.argv[2:]
    if op == "_coleta":
        coleta(*resto)
    elif op == "baixa":
        sys.exit(baixa(resto or list(CONJ)))
    elif op == "compara":
        sys.exit(compara())
    elif op == "promove":
        sys.exit(gate(["--promover"]))
    elif op == "refaz":
        refaz()
    else:
        sys.exit(__doc__)
