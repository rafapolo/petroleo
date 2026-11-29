# Achados

Cada fato: ordem de grandeza esperada antes, conta nos dados que a página carrega, segunda via, busca na web,
e por que merece ser contado. Números do roteiro saem de `valores()` no tour; este arquivo é o registro.

| # | fato | esperado | medido (1ª via) | 2ª via | web | por que contar | status |
|---|---|---|---|---|---|---|---|
| 1 | 31.348 poços no cadastro; 6.146 produzindo e 6.301 abandonados de vez: **mais abandonados que produzindo** | ~30 mil poços, ~1/4 produzindo | `bd_anp_pocos_sirgas` por SITUACAO | cadastro do outro servidor (`sisroc_pocos_gishub_db`): 31.323 · 6.092 · 6.201, a mesma relação | não achei publicado a comparação abandonados × produzindo (buscas: "poços abandonados permanentemente ANP produzindo", "Brazil wells permanently abandoned vs producing") | o mapa mostra mais passado do que presente; o descomissionamento já é do tamanho da produção | **entra** |
| 2 | **76,4%** do petróleo de 2023 veio do pré-sal | ~3/4 | `poco_mes.pre_sal`, 2023, petróleo | soma 3,40 M bbl/dia = número público da ANP para 2023 (gotcha `vazao_diaria_media_do_mes`) | ANP, encarte do boletim de dez/2023: 76,07% em boe | contexto: a virada do mapa para o mar | **entra** (contexto, publicado) |
| 3 | 100 poços produziram **68%** do petróleo de 2023, entre 7.696 que produziram | concentração alta, 50–70% | `poco_mes` 2023, ranking por poço | soma dos 100 por mês bate com o total anual (mesma tabela, conta mensal × anual) | não achei publicado (buscas: "100 poços concentram produção petróleo Brasil", "top 100 wells share Brazil oil output") | um punhado de poços do pré-sal sustenta o país | **entra** |
| 4 | o poço que mais produziu de jul/2005 a dez/2023: **7-JUB-34H-ESS** (Jubarte), 76,6 M barris | dezenas de milhões | `poco_mes`, soma × dias do mês | soma ano a ano (0,6 M em 2012, 8,7 M em 2013…) reproduz o total | não achei publicado o ranking por poço | um poço só, num campo do Espírito Santo | reserva |
| 5 | 74 FPSOs são 40% das 183 unidades mas **79% da capacidade** de processar petróleo (9,9 de 12,5 M bbl/dia); as 83 fixas, 6% | FPSO domina | `geoanp_unidade_de_producao` por tipo | soma por tipo = soma total; contagem por tipo bate com o painel | não achei publicado essa divisão | o mar profundo trocou a plataforma fixa pelo navio | **entra** |
| 6 | quatro FPSOs de 225 mil bbl/dia lado a lado em Búzios (Almirante Tamandaré, P-80, P-82, P-83), sobre 1.880–2.100 m de água | — | `geoanp_unidade_de_producao` (capacidade, lâmina, posição) | posições a menos de 25 km umas das outras no mapa | Petrobras divulga Búzios como o maior campo em águas profundas do mundo (contexto) | a órbita do filme | **entra** (cena de órbita) |
| 7 | a unidade mais funda: **P-81, sobre 2.510 m** de água | 2–2,5 km | `MED_DISTANCIA_LAMINA` | lâmina dos poços do mesmo campo (`LAMINA_DAG`) na mesma faixa | a conferir na ficha da Petrobras | dimensão física do pré-sal | reserva |
| 8 | **1.627 blocos** arrematados de 1998 a 2026; **2005** foi o ano com mais (251, 7ª Rodada) | ~1.500 | camada `leiloes` (uma tabela por rodada) | série por ano (`series.py`) soma 1.627 | 6º ciclo da OPC em 7/10/2026 com 49 blocos arrematados (imprensa), igual à camada | o leilão como relógio do mapa | **entra** |
| 9 | Maricá recebeu **15,9%** de tudo o que foi pago a municípios em royalties e participação especial em 12 meses (R$ 3,74 de 23,45 bi) | primeiro lugar, ~15% | `fluxo.py` (nov/2024–out/2025) | tabela mensal de royalties por ano: R$ 2,63 bi (2,26 até out/2024 com o nome antigo + 2,17 em 2025); a fonte trocou o formato do nome em nov/2024 (`marica` → `marica-rj`) | imprensa: Maricá lidera royalties e PE em 2025 e 2026; R$ 4,2 bi em rendas petrolíferas em 2025 | uma cidade recebe 1/6 do dinheiro do petróleo destinado a mais de 990 municípios | **entra** |
| 10 | os 30 maiores municípios levam **73%** | concentrado | `fluxo.py` | soma direta dos 995 | não achei publicado com esse recorte | a fita do fluxo afina rápido | **entra** (junto do 9) |
| 11 | registros de **pinguim-de-magalhães**: 1.957 em julho, 58 em março (Santos–Campos e costa até o RS) | pico no inverno | `aves` (GBIF), por mês | série por espécie e mês (`series.py`) | PMP-BS: encalhes concentrados em jul–ago; temporada jun–out | a plataforma fica no caminho de quem migra; mostra presença registrada, não população (gotcha `esforco_nao_e_abundancia`) | **entra** |
| 12 | **45%** dos 39.106 postos são bandeira branca | 40–45% | `bd_anp_postos_combustiveis` | contagem por bandeira na camada de ladrilhos (mesmos 39.106) | a ANP publica ~45% de bandeira branca (contexto) | fecho: do poço ao posto | **entra** (contexto) |
| 13 | 10.762 km de gasodutos de transporte | ~10 mil km | `geoanp_gasodutos_de_transporte`, EXTENS_KM | soma do comprimento geométrico (a conferir) | ANP/EPE citam ~9.400 km de malha de transporte: diverge | — | **descartado**: soma da fonte inclui trechos duplicados ou ramais; não usar sem conferir |
| 14 | FPSO Anna Nery com 250 mil bbl/dia | ~70 mil | cadastro diz 250.000 | — | a capacidade divulgada é bem menor | — | **descartado**: provável erro de cadastro; a ficha mostra o valor da fonte |

## Ressalvas

- Produção por poço só vai até dez/2023 (a ANP não publica mais o arquivo): os fatos 3 e 4 dizem o ano.
- Royalties: de nov/2024 a abr/2025 a fonte traz ~780 municípios por mês, contra ~980 nos outros meses. O total de
  12 meses (R$ 23,45 bi) e o ranking podem estar um pouco abaixo do real para municípios pequenos; Maricá e os maiores
  aparecem em todos os meses.
- O 4º ciclo da Oferta Permanente de Partilha (7 blocos) foi marcado para o mesmo período do 6º da Concessão
  (out/2026); a data exata da sessão não foi confirmada.
- Aves: registro não é contagem (avistamento, encalhe, exemplar de museu); nenhuma rota é desenhada.
