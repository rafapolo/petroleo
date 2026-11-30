# Petróleo

**O petróleo e o gás do Brasil num mapa só**: 31 mil poços, 183 plataformas em 3D, quase 30 anos de leilões, dutos,
refinarias, usinas de biocombustíveis, 39 mil postos, as aves marinhas que passam pelo pré-sal e o caminho dos
royalties até os municípios.

**→ [rafapolo.github.io/petroleo](https://rafapolo.github.io/petroleo/)**

![O mapa: bacias, campos, poços, plataformas, dutos e refinarias](docs/img/mapa.jpg)

| | |
|---|---|
| ![Plataformas em 3D na Bacia de Campos](docs/img/plataformas-3d.jpg) | ![Blocos arrematados até 2013, com a linha do tempo](docs/img/leiloes.jpg) |
| **3D**: cada unidade com o modelo do seu tipo (jaqueta, FPSO, semissubmersível, TLWP, navio-sonda, FSO…); os risers descem pela lâmina d'água real e a chama cresce com a capacidade de processar petróleo. | **Leilões**: da Rodada Zero (1998, concessão sem licitação à Petrobras) ao 6º ciclo da Oferta Permanente (2026), numa camada com ano e regime; o histograma embaixo é o controle do tempo. |
| ![Royalties e participação especial indo do mar aos municípios](docs/img/royalties.jpg) | ![No celular](docs/img/celular.jpg) |
| **Royalties**: R$ 30,5 bi pagos a 998 municípios em 12 meses; os 30 maiores levam 73%. | **Celular**: painel vira gaveta, toque abre a ficha, o mapa vem primeiro. |

## O que tem

- **Exploração e produção**: bacias sedimentares, polígono do pré-sal, setores, blocos sob contrato, planos de avaliação,
  campos (cor = petróleo por dia nos 12 meses mais recentes), campos devolvidos, poços (tamanho = petróleo produzido de 2005
  a 2023) e plataformas.
- **Gás e eletricidade** (EPE): termelétricas a gás, óleo e carvão, em operação e previstas; pontos de entrega, estações de
  compressão e redes de distribuição de gás.
- **Segurança**: 26.757 incidentes comunicados à ANP desde 2012, por tipo e gravidade, com linha do tempo.
- **Leilões**: blocos arrematados por rodada e regime (concessão, partilha, cessão onerosa), áreas em oferta, blocos
  devolvidos e judicializados.
- **Infraestrutura**: gasodutos e oleodutos, terminais de líquidos e de GNL, refinarias, unidades e polos de processamento
  de gás, centrais petroquímicas, formuladores e produtores de solventes.
- **Biocombustíveis e varejo**: usinas de etanol, biodiesel e biometano; postos e revendas por bandeira.
- **Vida marinha**: registros de 10 aves migratórias (pinguim-de-magalhães, pardelas, albatrozes, petréis, trinta-réis),
  mês a mês. São presença registrada (avistamento, encalhe, coleção), não rota nem contagem de população.
- **Royalties**: royalties e participação especial por município, pagos de dez/2025 a nov/2026. A ANP não publica de qual campo
  sai cada pagamento; o arco parte do centro da produção confrontante ao estado.

Todas as camadas dos geoserviços da ANP entraram, **sem as duplicatas** que a fonte publica com vários nomes (uma
tabela por grupo idêntico, um servidor por tema). Ficaram de fora a sísmica e os levantamentos não sísmicos.

## Fontes

- **ANP**: geoserviços de exploração e produção, abastecimento e infraestrutura; produção de petróleo e gás por poço;
  royalties e participação especial.
- **EPE**: termelétricas e a malha de gás.
- **IBGE**: limites estaduais e municipais e sedes municipais.
- **[GBIF.org](https://www.gbif.org)**: ocorrências de aves, com a licença de cada conjunto (CC0 ou CC BY).

## Como é feito

| arquivo | o que faz |
|---|---|
| `pipeline/camadas.py` | o catálogo: uma camada por tema, com o SQL de cada uma |
| `pipeline/exporta.py` | lê o lake, grava GeoJSONSeq e gera **um PMTiles por camada** (tippecanoe); camadas pequenas de pontos vão em GeoJSON |
| `pipeline/fluxo.py` | royalties + participação especial por município e os arcos |
| `pipeline/series.py` | séries da linha do tempo (blocos por ano e regime, aves por mês) |
| `index.html`, `app.js`, `app.css`, `i18n.js` | a página: MapLibre + pmtiles, sem servidor de ladrilhos |
| `tres.js` | o modo 3D: camada customizada do MapLibre com three.js, modelos instanciados |
| `scripts/build.js` | o build que o Pages publica |

**Desempenho**

- Cada camada só baixa quando liga.
- PMTiles é lido por pedaços (HTTP Range): só os ladrilhos à vista, em qualquer zoom.
- Nomes de arquivo com o hash do conteúdo, e o service worker guarda os dados entre deploys.
- O JS vai em dois arquivos: `vendor`, com MapLibre e pmtiles, quase nunca muda; o app tem 13 KB em gzip.
- CSS e catálogo vão embutidos na página.
- O three.js só é baixado quando o 3D liga.
- Renderização limitada a 2× de densidade de pixels.

```bash
bun install
bun run dev      # http://localhost:8790 (servidor com Range, que o PMTiles exige)
bun run build && bun run dist
bun run dados    # refaz as camadas a partir do lake (precisa de acesso a ele e ao repositório rodado); rotina completa em tasks/atualizar-dados.md
```

Interface em português; inglês com `?lang=en`.
