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
  e girar com dois dedos (o 3D agora abre sempre, sem botão, e a câmera gira livre).
- [ ] Modelinhos em terra (refinarias, terminais, usinas, postos) em vários zooms: nada encosta em nada?
- [ ] Postos em 3D numa cidade densa (São Paulo, zoom 13–15): limite de 3 mil postos à vista.
- [ ] Tema claro: só o mapa inicial e o painel foram vistos (2026-11-30); falta o tour e as camadas novas.
- [ ] Tour no celular em tempo real (a passada em tempo real foi só em 1280 × 800); olhar a cena nova do PIB a 390 × 844.
- [ ] Inglês (`?lang=en`): ninguém revisou o texto.

## Quebrado

- [ ] **Teste do som instável**: "o mesmo lugar soa igual" falha em ~1 de 3 rodadas da suíte desde as camadas novas
  (2026-11-30). Antes passava 5 de 5. Já corrigido: a nota de cada plataforma vinha da posição na lista (agora vem do
  nome). Sobra outra causa; esperar os ladrilhos (`areTilesLoaded`) não resolveu. Ver se o som muda de verdade para quem
  usa ou só no teste: comparar `som.leitura()` em duas visitas e achar qual classe muda (a contagem por camada é igual).
- [ ] Mancha dourada dos royalties no litoral do Rio com o Brasil inteiro na tela: os círculos se juntam e escondem o
  tracejado. Diminuir os círculos nos zooms baixos.

## Camadas novas (2026-11-30)

- [ ] Incidentes: a posição é a que a empresa informou; conferir uma amostra (pontos em terra longe de campo, no Rio).
  A categoria é regra de palavra no tipo informado (`pipeline/camadas.py`, `INCIDENTES`); olhar os 1.893 "outros".
- [ ] Termelétricas: potência veio em kW e virou MW (÷1000), conferir 2–3 usinas conhecidas (GNA, Porto de Sergipe).
- [ ] Ficha em inglês das camadas novas: tipos de incidente, combustível e dono ficam em português (vêm assim da fonte).
- [ ] Redes de distribuição de gás com detalhe desigual (CE, PE e RS muito mais densos): dito nas notas, não corrigido.
- [ ] Tour: nenhuma cena usa as camadas novas nem os campos de 2026; o número "{presal}% do petróleo de 2023" segue de 2023.

## Dados

- [x] Royalties: a janela andou para dez/2025–nov/2026 e os meses com ~780 municípios saíram dela (`tasks/atualizar-dados.md`).
- [ ] Produção por poço só até dez/2023 (a ANP parou de publicar o arquivo): rever se voltar.
- [ ] O `refaz` depende de dois raspadores que ficam fora de qualquer git, na pasta local do rodado:
  `scripts/scrap/anp_royalties_beneficiario.py` e `anp_producao_campo.py`. Clone novo sem eles: `bun run dados` quebra.
  Decidir com o rodado se entram no espelho (a sessão rodado-bf levou ao usuário).
- [ ] Produção por campo: as planilhas de jun e jul/2025 vêm com vírgula decimal e o raspador pula. Não pesa hoje
  (janela out/2025–set/2026); pesa se a janela voltar ou se quiser série longa.
- [ ] Gás por campo: a planilha só traz a base dos royalties (41–47% do produzido). Achar outra fonte se a ficha for
  mostrar gás de novo (a coluna `gas_dia` saiu dos campos).
- [ ] Pré-sal na ficha dos campos ainda vem da produção por poço de 2023.
