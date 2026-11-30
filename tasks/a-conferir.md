# A conferir mais tarde

O que ficou sem ouvido humano, sem segunda via ou sem teste em aparelho de verdade (2026-11-30).

## Ouvir

- [ ] **Som do tour inteiro** (`/tour/`): ninguém ouviu. Os testes só garantem que soa sem estourar
  (pico entre 0,005 e 1 por cena), que pausa e que o mudo funciona. Ouvir se o tema "mar fundo e máquina"
  (ré menor, 72 bpm) funciona cena a cena, em especial:
  - [ ] a melodia da produção de 2000 a 2025 (cena PIB);
  - [ ] a série de blocos por ano (cena dos leilões);
  - [ ] os 12 meses do pinguim (cena das aves);
  - [ ] a órbita de Búzios: sonar, chiado do flare e casa de máquinas juntos.
- [ ] **Som ambiente fora do tour** (botão ♪ no canto): volume mais baixo, dorme depois de 60 s parado.

## Fatos sem segunda via ou sem busca (detalhe em `design/achados.md`)

- [ ] #1 abandonados × produzindo **por bacia**: só um cadastro (`bd_anp_pocos_sirgas`); conferir Campos no
  outro (`sisroc_pocos_gishub_db`).
- [ ] #2 pré-sal 76,4%: a conferência pela geometria (poço dentro do polígono do pré-sal) deu erro de consulta e não rodou.
- [ ] #3 100 poços = 68%: falta uma conta independente do numerador (hoje é a mesma tabela).
- [ ] #6 capacidade de 225 mil bbl/dia da **P-83**: só uma fonte de imprensa; P-80 e P-82 ainda não produzem
  (a frase diz "no cadastro").
- [ ] #12 bandeira branca 45,1%: abrir a tabela 3.18 do anuário da ANP (participação por bandeira).
- [ ] 4º ciclo da Oferta Permanente de Partilha (7 blocos): confirmar a data da sessão (posto como 2026).
- [ ] Fora do filme e sem busca: #4 (poço que mais produziu), #5 (FPSOs = 79% da capacidade), #7 (P-81 a 2.510 m),
  #10 (30 municípios = 73%).
- [ ] Descartados por desconfiança, não conferidos: #13 (10.762 km de gasodutos) e #14 (Anna Nery com 250 mil bbl/dia
  no cadastro). Se confirmados como erro da fonte, avisar na ficha.

## Testar em aparelho de verdade

- [ ] 3D num celular real (só testado com WebGL por software): desempenho na órbita de Búzios, gesto de inclinar
  e girar com dois dedos, botão 3D no canto.
- [ ] Modelinhos em terra (refinarias, terminais, usinas, postos) em vários zooms: nada encosta em nada?
- [ ] Postos em 3D numa cidade densa (São Paulo, zoom 13–15): limite de 3 mil postos à vista.
- [ ] Tema claro (só o escuro foi olhado em captura).
- [ ] Tour no celular em tempo real (a passada em tempo real foi só em 1280 × 800); olhar a cena nova do PIB a 390 × 844.
- [ ] Inglês (`?lang=en`): ninguém revisou o texto.

## Dados

- [ ] Royalties: de nov/2024 a abr/2025 a fonte traz ~780 municípios por mês, contra ~980 nos outros meses
  (gotcha no rodado). Quando a ANP completar, refazer `pipeline/fluxo.py`.
- [ ] Produção por poço só até dez/2023 (a ANP parou de publicar o arquivo): rever se voltar.
