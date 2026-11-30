# Atualizar os dados (rotina)

Aberta em 2026-11-30, a pedido. **Frequência:** mensal, depois do dia 25 (quando a ANP publica a planilha de royalties
do mês). Coleta de tudo: cerca de 40 min.

```bash
python3 pipeline/atualiza.py baixa      # todas as fontes -> staging; confere que nada do lake mudou
python3 pipeline/atualiza.py compara    # tira o que é igual; o gate julga o resto
python3 pipeline/atualiza.py promove    # troca só o que passou (histórico e backup são do gate)
python3 pipeline/atualiza.py refaz      # royalties do mês, camadas, fluxo, séries e fatos; tabela do que mudou
bun run dev &  TOUR_URL=http://localhost:8790/ bun test tests ; bun run build
```

Depois: ler a tabela do `refaz`, conferir README e `design/achados.md` (números escritos à mão) e registrar abaixo.

**Cuidados**

- Sempre por `atualiza.py`, nunca o gate direto nestes raspadores.
- Nada é forçado (`--aceitar-encolher`, `--conformar`): o que reprovar fica como está e vem para o registro.
- `baixa pe` sozinho zera também o staging das tabelas (mesmo conjunto): rodar `baixa tabelas pe`.
- O raspador das planilhas de royalties e os endereços das fontes ficam fora deste repositório (público).

## Rodada de 2026-11-30

Fontes: 265 tabelas baixadas; 246 idênticas ao lake, 2 só com o carimbo de carga mudado, 12 trocadas, 2 reprovadas, 3 novas.

| | |
|---|---|
| **Trocadas** | sísmica 2D (2 tabelas) e 3D (1): rótulos corrigidos na fonte; importação/exportação (4); vendas (5, com mais um mês) |
| **Reprovadas** (sem mudança) | `bd_anp_dados_tecnicos_sismica_3d` e `geoanp_sismica_3d_old`: 3.765 → 3.756, só porque o gate tira 9 linhas repetidas da fonte |
| **Novas** (sem view) | `basemap_limites_america_do_sul_sirgas`, `_estaduais`, `_municipais` |
| **Quebradas na fonte** | 6 camadas (3 do pré-sal, solventes, sísmica 2D antiga, terminais de líquidos); o mapa usa outras equivalentes |

Mapa: só mudou o **fluxo dos royalties**, que estava um ano atrás.

| | antes | agora |
|---|--:|--:|
| janela | nov/2024–out/2025 (competência) | dez/2025–nov/2026 (pagamento) |
| municípios | 995 | 998 |
| total | R$ 23,5 bi | R$ 30,5 bi |
| 30 maiores | 73% | 73% |
| Maricá | 15,9% | 16,3% (R$ 5,0 bi) |

O CSV aberto de royalties parou em out/2025; a ANP segue publicando planilhas mensais. Conferência em 2025: 10.478 pares
município × mês, 100% iguais ao lake. A soma de cada mês bate com o total da planilha (fora "Depósitos judiciais", que
não vão a município).

De onde vem o salto de R$ 23,5 para R$ 30,5 bi (medido): a troca de competência por mês de pagamento quase não pesa (a
janela antiga dá 20,90 e 20,96 bi de royalties nas duas bases). A janela antiga estava **subestimada**: a participação
especial que usamos começa em 2025 e faltava a paga em nov–dez/2024. Na mesma base, dez/2024–nov/2025 dá R$ 24,3 bi
(20,94 + 3,32) e dez/2025–nov/2026 dá R$ 30,5 bi (26,74 + 3,76): +26%, dinheiro pago de fato.

Poços e campos foram regerados com ordem e soma determinísticas (o conteúdo é o mesmo, menos 2 poços em 1 unidade).

**Continua parado na fonte:** produção por poço (dez/2023; conferido na página em 2026-11-30, nenhum arquivo mais novo).
**Não revisto nesta rodada:** PIB (IBGE), malhas e sedes municipais (sede é de 2010).

## Camadas feitas em 2026-11-30 (1 a 4 da lista abaixo)

- **Campos**: cor = petróleo por dia nos 12 meses de competência mais recentes (out/2025–set/2026), das planilhas de
  apuração de royalties (raspador local `anp_producao_campo.py`, chamado no `refaz`). A soma bate com a série estadual em
  todos os 12 meses (diferença ≤ 0,002%). Gás ficou de fora: a coluna é a base dos royalties, 41–47% do produzido.
  As áreas de acordo (`AnC_MERO`, `AnC_TUPI`...) não casam com campo do cadastro: 0,8% do volume, dito nas notas.
  Duas planilhas de 2025 (jun e jul) vêm com vírgula decimal e não entram; a janela de 12 meses não precisa delas.
- **Incidentes**: 26.757 de 2012 a hoje (fora 1.538 só com "Reclassificação" e 2.723 com ano 1900); categoria pela mais
  grave entre os tipos informados, tamanho pela gravidade, contorno quando houve morte (36 mortes).
- **Termelétricas, entrega, compressão, distribuição**: da EPE, sem tratamento.

## Camadas propostas

| # | camada | o que tem | medida | esforço |
|--:|---|---|---|---|
| 1 | **Campos com produção de 2026** (troca a de 2023) | petróleo e gás por campo e mês, planilhas mensais | set/2026: 332 campos, 4.710,97 mil bbl/dia, contra 4.710,97 na série estadual; 317 casam pelo nome (99,2% do volume; faltam as áreas de acordo, como `AnC_MERO`) | médio |
| 2 | **Incidentes de segurança** com linha do tempo | vazamento, incêndio, queda de objeto, parada; gravidade, instalação | 32.132 no total, 28.295 com ano (2012–2026) e posição plausíveis; 5.672 com volume de substância | médio |
| 3 | **Termelétricas a combustível fóssil** (gás, óleo e carvão) | potência, combustível, dono; previstas | 102 existentes + 9 previstas | baixo |
| 4 | **Malha de gás completa**: compressão, entrega, distribuição | pontos e redes que faltam entre o duto e a cidade | 56 + 165 + 19 feições | baixo |
| 5 | **Bases de combustíveis e de GLP** | capacidade e dono | 280 + 176 | baixo |
| 6 | **Consumo por município** (coroplético sobre os municípios) | vendas de gasolina, diesel, etanol, GLP | 5.545 municípios em 2024 | médio |
| 7 | **Terminais aquaviários por movimento** | volume por mês e produto | 130 terminais, até set/2026; falta casar com a posição | médio |
| 8 | **Conflito**: unidades de conservação e terras indígenas | contorno para cruzar com blocos e ofertas | 1.934 + 665 | baixo |

Não propostas: eólica offshore (68 projetos, outro tema); pontos isolados de H2; produção dos poços terrestres de 2026
(existe, mas só em terra).
