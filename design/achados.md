# Achados

Cada fato: ordem de grandeza esperada antes, conta nos dados, segunda via, busca na web e por que merece ser contado.
Aqui está o que **foi feito**, linha a linha. Onde não houve busca, está escrito. Os números do filme saem de
`valores()` (contados na página ou em `dados/fatos.*.json`, de `pipeline/fatos.py`).

| # | fato | esperado | 1ª via | 2ª via | web | status |
|---|---|---|---|---|---|---|
| 1 | Na **Bacia de Campos**, 2.306 poços abandonados de vez; 336 produzem. No país: 6.301 × 6.146 | a bacia mais velha do mar, mais abandonados | `bd_anp_pocos_sirgas` por BACIA e SITUACAO | o país pelo outro cadastro (`sisroc_pocos_gishub_db`): 6.201 abandonados × 6.092 produzindo, a mesma relação; por bacia não conferido no segundo cadastro | buscas "poços abandonados permanentemente Brasil ANP número descomissionamento" e (en) nenhuma traz a contagem; a ANP estima R$ 57 bi em descomissionamento em 2023–2027: não achei publicado a comparação | **entra** (cena 2, números de Campos). A câmera estava sobre a Bacia Potiguar, que tem o contrário (3.009 produzindo × 500 abandonados): trocada |
| 2 | **76,4%** do petróleo de 2023 veio do pré-sal | ~3/4 | `poco_mes.pre_sal`, 2023, petróleo | o total (3,40 M bbl/dia) bate com o número público da ANP para 2023; a conferência pela geometria (poço dentro do polígono do pré-sal) deu erro de consulta e **não foi feita** | ANP, encarte do boletim de dez/2023: 76,07% em boe; Petrobras (20-F 2023) diz 81% (outro recorte) | **entra** (contexto publicado) |
| 3 | 100 poços produziram **68,0%** do petróleo de 2023, entre 7.696 que produziram | 50–70% | `poco_mes` 2023, ranking por poço | o denominador (3.401.169 bbl/dia) é o mesmo total da ANP do fato 2; segunda conta independente do numerador **não feita** | "Brazil oil production concentrated few wells pre-salt top wells share" (en): não achei publicado; a ANP contou 6.424 poços produzindo em jul/2023, 515 no mar (imprensa) | **entra**; "100" é corte editorial, não dado (`literais`) |
| 4 | o poço que mais produziu de jul/2005 a dez/2023: 7-JUB-34H-ESS (Jubarte), 76,6 M barris | dezenas de milhões | `poco_mes`, soma × dias do mês | soma ano a ano reproduz o total | busca não feita | fora do filme |
| 5 | 74 FPSOs são 40% das 183 unidades e 79% da capacidade de processar petróleo | FPSO domina | `geoanp_unidade_de_producao` por tipo | soma por tipo = soma total | busca não feita | fora do filme |
| 6 | quatro FPSOs de **225.000** bbl/dia no cadastro, lado a lado em Búzios (Almirante Tamandaré, P-80, P-82, P-83), sobre 2.003 m de água em média | — | cadastro (capacidade, lâmina, posição) | posições a menos de 25 km entre si | capacidade de 225 mil bbl/dia confirmada para Almirante Tamandaré, P-80 e P-82 (Petrobras, OGJ, World Oil); P-80 e P-82 **ainda vão entrar em produção** (World Oil, ago/2026): a frase diz "no cadastro" | **entra** (cena de órbita) |
| 7 | a unidade mais funda: P-81, sobre 2.510 m | 2–2,5 km | `MED_DISTANCIA_LAMINA` | não feita | busca não feita | fora do filme |
| 8 | **1.512 blocos** arrematados em 28 anos de leilões (1999–2026); 2005 foi o ano com mais (251, 7ª Rodada). Mais 115 blocos da Rodada Zero (1998) | ~1.500 | camada `leiloes` (uma tabela por rodada) | série por ano (`series.py`) soma o mesmo total | **Rodada Zero não foi leilão**: contrato-modelo da ANP, "com prévia dispensa de licitação" à Petrobras; 6º ciclo da OPC com 49 blocos em 7/10/2026 (imprensa), igual à camada | **entra**, sem a Rodada Zero na conta |
| 9 | Maricá recebeu **15,9%** do pago a municípios em royalties e participação especial em 12 meses (R$ 3,7 de 23,45 bi) | primeiro lugar | `fluxo.py` (nov/2024–out/2025) | tabela mensal por ano: R$ 2,26 bi até out/2024 com o nome `marica` e R$ 0,47 bi em nov–dez/2024 como `marica-rj`; a fonte trocou o formato do nome (gotcha no rodado) | imprensa: Maricá lidera royalties e PE em 2025 e 2026; R$ 4,2 bi em rendas petrolíferas em 2025 | **entra** |
| 10 | os 30 maiores municípios levam 73% | concentrado | `fluxo.py` | soma direta dos 995 | busca não feita | só na camada, não no filme |
| 11 | registros de pinguim-de-magalhães: 1.957 em julho, 58 em março (34×) | pico no inverno | `aves` (GBIF), por mês | série por espécie e mês (`series.py`) | PMP-BS: encalhes concentrados em jul–ago, temporada de jun a out | **entra**; é registro, não população |
| 12 | **45,1%** dos 39.106 postos são bandeira branca | 40–45% | `bd_anp_postos_combustiveis` | contagem no arquivo que virou ladrilho: 17.639 de 39.106 = 45,11% | a ANP publica 21.667 postos de bandeira branca em 31/12/2024 (apresentação de fev/2025), com outro total; a tabela 3.18 do anuário tem a parte por bandeira, não aberta | **entra** |
| 13 | 10.762 km de gasodutos de transporte | ~10 mil km | soma de EXTENS_KM | não feita | busca não feita; de memória, a malha publicada é menor | **descartado** |
| 14 | FPSO Anna Nery com 250 mil bbl/dia | — | cadastro diz 250.000 | — | busca não feita; de memória, a capacidade divulgada é menor | **descartado**; a ficha mostra o valor da fonte |

## Ressalvas

- Produção por poço só vai até dez/2023 (a ANP não publica mais o arquivo).
- Royalties: de nov/2024 a abr/2025 a fonte traz ~780 municípios por mês, contra ~980 nos outros meses (gotcha no rodado).
- 4º ciclo da Oferta Permanente de Partilha (7 blocos): marcado para o mesmo período do 6º da Concessão (out/2026);
  data exata da sessão não confirmada.
- Aves: registro não é contagem (avistamento, encalhe, exemplar de museu); nenhuma rota é desenhada.
