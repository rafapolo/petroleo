# Tour

Webdoc de ~92 s (medido em tempo real, 1280 × 800), em `?tour=1` ou `/tour/`. Motor da skill webdoc
(`tour.js`, `som.js`, `tour.css`, copiados); o que é deste site está em `tour-petroleo.js`.

## Regras

- Teto de 120 s, conferido em código; o roteiro é recusado se tiver algarismo digitado à mão
  (única exceção em `literais`: "100 poços", corte editorial do ranking).
- Durante o filme, tudo travado: só Esc (sai), espaço (pausa) e M (som). Painel, canto e linha do tempo somem.
- Esc devolve camadas, ano, mês, 3D e câmera; visto até o fim, a câmera fica onde o filme terminou.
- Zoom de tela pequena: o roteiro é para 1280 × 800 e desconta `log2(min(w/1280, h/800))`; no celular a
  câmera reserva 26% embaixo para a legenda (14% no desktop).
- A linha do tempo dos leilões e o mês das aves são chaves da câmera (`ano`, `mes`): andam no relógio do motor,
  sem `setTimeout`.

## Cenas

| # | cena | câmera | frase (pt) |
|---|---|---|---|
| 1 | abertura | Brasil, z3,7 → 4,0 | {pocos} poços, {plataformas} plataformas: o petróleo do Brasil num mapa. |
| 2 | abandonados | Bacia de Campos, z8,9, inclinado 45°, gira 18° | Na Bacia de Campos, {aband_campos} poços estão abandonados de vez; {prod_campos} produzem. |
| 3 | pré-sal | Bacia de Santos, z7,7, 55°, liga o 3D | {presal|1}% do petróleo de 2023 saiu do pré-sal, no mar de Santos e Campos. |
| 3b | PIB | Sudeste, z5,9, 40°, gira −12° | Em 2025 o Brasil tirou {producao|2} milhões de barris por dia; a indústria extrativa (petróleo, gás e minério) foi {extrativa|1}% do PIB. Som: a produção de 2000 a 2025 vira melodia. |
| 4 | Búzios | órbita de 360° em volta dos 4 FPSOs, z11,7, 68°, 18 s | Quatro FPSOs de {cap_buzios} barris por dia no cadastro, lado a lado, sobre {lamina} m de água. |
| 5 | concentração | pré-sal, z7, anéis nos 100 poços de 2023 | 100 poços deram {top100|1}% do petróleo do ano, entre {produziram} que produziram. |
| 6 | leilões | Brasil, z4,4, `ano` 1998 → 2026 | {blocos} blocos arrematados em {anos} anos de leilões; 2005 foi o ano com mais. (sem a Rodada Zero, que não foi leilão) |
| 7 | Maricá | fluxo dos royalties, z7,1 → 7,7 | Maricá recebeu {marica|1}% do que foi pago a municípios: R$ {marica_bi|1} bi. |
| 8 | aves | costa Sul, z5,5, `mes` = julho | Em julho, os registros de pinguim-de-magalhães são {razao}× os de março. |
| 9 | fecho | Brasil, postos | Do poço ao posto: {postos} postos, {branca|1}% sem bandeira. |

## Números e conferência

Todos em `design/achados.md` (duas vias + busca). Os que a página não carrega inteiros vêm de `dados/fatos.*.json`
(`pipeline/fatos.py`); os outros são contados no navegador (catálogo, séries da linha do tempo).

## Som

Mar fundo e máquina, ré menor pentatônica, 72 bpm, sala de 4,2 s.

- **Bordão grave:** o mar fundo.
- **Pulso abafado:** a casa de máquinas, que cresce com plataformas e refinarias à vista.
- **Sonar:** um ping por compasso quando há plataforma na tela.
- **Chiado do flare:** perto e inclinado.
- **Vozes por classe:**

  | classe | timbre |
  |---|---|
  | plataforma | seno longo |
  | poço | tique curto |
  | refinaria | quadrada grave |
  | posto | golpe metálico |
  | ave | dois assobios |
  | fluxo | sininhos |
  | duto | triângulo grave |

- **Fato de cada cena:** toca o seu número. A cena dos leilões toca a série de blocos por ano; a das aves, os 12 meses do pinguim.

## Testes

`TOUR_URL=http://localhost:8790/ bun test tests/tour.test.ts`: 10 de 10 (convite sem áudio antes do clique, visto até
o fim em pt e en, trava e Esc, pico do som entre 0,005 e 1, pausa e mudo, música mudando com o zoom, movimento
reduzido, legenda no celular, roteiro inválido sem derrubar o site). Passada em tempo real: 80 s, sem erro no console.
**De ouvido ninguém conferiu**: só o ouvido diz se a música é boa.
