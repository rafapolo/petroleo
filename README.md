# Petróleo

O petróleo e o gás do Brasil num mapa: poços, campos, plataformas, sísmica, 27 anos de leilões, dutos,
refinarias, usinas de biocombustíveis, postos e o caminho dos royalties até os municípios.

Dados da ANP (geoserviços de exploração e produção, abastecimento e infraestrutura; produção por poço;
royalties e participação especial) e do IBGE (limites e sedes municipais).

## Como é feito

- `pipeline/camadas.py`: o catálogo, uma camada por tema, sem as duplicatas que a fonte publica com
  vários nomes.
- `pipeline/exporta.py`: lê o lake, grava GeoJSONSeq e gera um PMTiles por camada (tippecanoe). Camadas
  pequenas de pontos vão em GeoJSON. Os nomes dos arquivos levam o hash do conteúdo.
- `pipeline/fluxo.py`: royalties e participação especial por município, de nov/2024 a out/2025. A ANP
  não publica de qual campo sai cada pagamento; o arco parte do centro da produção confrontante ao estado.
- `index.html`, `app.js`, `app.css`, `i18n.js`: a página (MapLibre + pmtiles, sem servidor de ladrilhos;
  cada camada só baixa quando liga).
- `bun run build`: um JS minificado com hash, CSS e catálogo embutidos, service worker. O Pages publica `dist/`.

```bash
bun install
bun run dev      # http://localhost:8790 (servidor com Range, que o PMTiles exige)
bun run build && bun run dist
```
