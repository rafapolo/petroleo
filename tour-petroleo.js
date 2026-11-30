/* Webdoc do Petróleo: roteiro, adaptador do MapLibre e tema sonoro. Motor em tour.js e som.js (copiados da skill).
   Números: {chave} vem de valores(), contado nos dados que a página carrega ou em dados/fatos.json (design/achados.md). */
(() => {
  const P = window.petroleo;
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  let FATOS = null;

  // ── roteiro: 9 cenas, escrito para 1280 × 800 ──
  const roteiro = [
    { id: 'abertura', camera: { centro: [-47.5, -15.5], zoom: 3.7, pitch: 0, bearing: 0 }, deriva: { zoom: 0.3 },
      liga: ['bacias', 'presal', 'blocos', 'pocos', 'plataformas', 'dutos', 'refinarias'], desliga: ['campos', 'fluxo'], tres: false,
      kicker: { pt: 'Brasil · 2026 · ANP', en: 'Brazil · 2026 · ANP' },
      frase: { pt: '{pocos} poços, {plataformas} plataformas: o petróleo do Brasil num mapa.', en: '{pocos} wells, {plataformas} platforms: Brazil’s oil on one map.' },
      som: { raiz: 0, fato: { valor: 'pocos', min: 1000, max: 50000, escala: 'log' } } },
    { id: 'abandonados', camera: { centro: [-40.25, -22.35], zoom: 8.9, pitch: 45, bearing: -15 }, arco: { zoom: -1.8 }, deriva: { bearing: 18, zoom: 0.25 },
      kicker: { pt: 'Bacia de Campos · ANP', en: 'Campos Basin · ANP' },
      frase: { pt: 'Na Bacia de Campos, {aband_campos} poços estão abandonados de vez; {prod_campos} produzem.', en: 'In the Campos Basin, {aband_campos} wells are permanently abandoned; {prod_campos} produce.' },
      som: { raiz: -2, fato: { valor: 'aband_campos', min: 100, max: 10000, escala: 'log' } } },
    { id: 'presal', camera: { centro: [-42.6, -24.6], zoom: 7.7, pitch: 55, bearing: 20 }, arco: { zoom: -2.2 }, deriva: { zoom: 0.5, bearing: 10 }, tres: true,
      kicker: { pt: 'Bacia de Santos · 2023 · ANP', en: 'Santos Basin · 2023 · ANP' },
      frase: { pt: '{presal|1}% do petróleo de 2023 saiu do pré-sal, no mar de Santos e Campos.', en: '{presal|1}% of 2023’s oil came from the pre-salt, off Santos and Campos.' },
      som: { raiz: -5, fato: { valor: 'presal', min: 0, max: 100 } } },
    { id: 'pib', camera: { centro: [-41.6, -22.6], zoom: 5.9, pitch: 40, bearing: 12 }, arco: { zoom: -0.6 }, deriva: { bearing: -12, zoom: 0.3 }, tres: true,
      kicker: { pt: 'Brasil · 2025 · ANP · IBGE', en: 'Brazil · 2025 · ANP · IBGE' },
      frase: { pt: 'Em 2025 o Brasil tirou {producao|2} milhões de barris por dia; a indústria extrativa (petróleo, gás e minério) foi {extrativa|1}% do PIB.',
        en: 'In 2025 Brazil pumped {producao|2} million barrels a day; extractive industries (oil, gas and ore) were {extrativa|1}% of GDP.' },
      som: { raiz: -3, fato: { serie: 'producao_serie', ms: 6000 } } },
    { id: 'buzios', camera: { centro: [-42.46, -24.69], zoom: 11.7, pitch: 68, bearing: 0 }, voo: 0.22, dur: 18000, deriva: { bearing: 360 }, tres: true,
      kicker: { pt: 'Búzios · ANP', en: 'Búzios · ANP' },
      frase: { pt: 'Quatro FPSOs de {cap_buzios} barris por dia no cadastro, lado a lado, sobre {lamina} m de água.', en: 'Four FPSOs of {cap_buzios} barrels a day on record, side by side, over {lamina} m of water.' },
      som: { raiz: -7, fato: { valor: 'lamina', min: 0, max: 3000 } } },
    { id: 'concentracao', camera: { centro: [-41.6, -23.6], zoom: 7.0, pitch: 35, bearing: 8 }, arco: { zoom: -0.8 }, deriva: { bearing: -12 }, tres: false, aneis: true,
      kicker: { pt: 'Brasil · 2023 · ANP', en: 'Brazil · 2023 · ANP' },
      frase: { pt: '100 poços deram {top100|1}% do petróleo do ano, entre {produziram} que produziram.', en: '100 wells gave {top100|1}% of the year’s oil, out of {produziram} that produced.' },
      literais: ['100 poços', '100 wells'], som: { raiz: -5, fato: { valor: 'top100', min: 0, max: 100 } } },
    { id: 'leiloes', camera: { centro: [-42, -16.5], zoom: 4.4, pitch: 0, bearing: 0, ano: 1998 }, voo: 0.12, dur: 13000, deriva: { ano: 28, zoom: 0.15 },
      liga: ['leiloes'], desliga: ['blocos', 'pocos'], aneis: false,
      kicker: { pt: 'Brasil · 1999–2026 · ANP', en: 'Brazil · 1999–2026 · ANP' },
      frase: { pt: '{blocos} blocos arrematados em {anos} anos de leilões; 2005 foi o ano com mais.', en: '{blocos} blocks awarded in {anos} years of auctions; 2005 had the most.' },
      som: { raiz: -3, fato: { serie: 'porano', ms: 9000 } } },
    { id: 'marica', camera: { centro: [-42.7, -23.3], zoom: 7.1, pitch: 30, bearing: -10 }, deriva: { zoom: 0.55, centro: [0.25, 0.15] },
      liga: ['fluxo'], desliga: ['leiloes'],
      kicker: { pt: 'Maricá · ANP', en: 'Maricá · ANP' }  /* a janela entra em inicia(), do catálogo */,
      frase: { pt: 'Maricá recebeu {marica|1}% do que foi pago a municípios: R$ {marica_bi|1} bi.', en: 'Maricá got {marica|1}% of what was paid to municipalities: R$ {marica_bi|1} bn.' },
      som: { raiz: 0, fato: { valor: 'marica', min: 0, max: 30 } } },
    { id: 'aves', camera: { centro: [-48.6, -28.6], zoom: 5.5, pitch: 25, bearing: 0, mes: 7 }, deriva: { zoom: 0.2 },
      liga: ['aves'], desliga: ['fluxo'],
      kicker: { pt: 'Costa Sul e Sudeste · GBIF', en: 'South and Southeast coast · GBIF' },
      frase: { pt: 'Em julho, os registros de pinguim-de-magalhães são {razao}× os de março.', en: 'In July, Magellanic penguin records are {razao}× those of March.' },
      som: { raiz: 2, fato: { serie: 'pinguim', ms: 5000 } } },
    { id: 'fecho', camera: { centro: [-47.5, -15.5], zoom: 4.3, pitch: 0, bearing: 0 }, deriva: { zoom: -0.3 },
      liga: ['postos', 'pocos'], desliga: ['aves'],
      kicker: { pt: 'Brasil · ANP', en: 'Brazil · ANP' },
      frase: { pt: 'Do poço ao posto: {postos} postos, {branca|1}% sem bandeira.', en: 'From well to pump: {postos} stations, {branca|1}% unbranded.' },
      som: { raiz: 0, fato: { valor: 'branca', min: 0, max: 100 } } },
  ];

  // ── adaptador ──
  const mapa = () => window.mapa;
  const ajusteZoom = () => Math.min(0, Math.log2(Math.min(innerWidth / 1280, innerHeight / 800)));
  const TOUR_LIGADAS = new Set();
  const ESC = (v) => (typeof v === 'number' ? v : 0);
  const adaptador = {
    async preparar() {
      const m = mapa();
      if (!m.getSource('tour-aneis')) {
        m.addSource('tour-aneis', { type: 'geojson', data: { type: 'FeatureCollection', features: FATOS.top100_pts.map((c, i) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: c }, properties: { i } })) } });
        m.addLayer({ id: 'tour-aneis', type: 'circle', source: 'tour-aneis', layout: { visibility: 'none' }, paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 3, 9, 9], 'circle-color': 'transparent',
          'circle-stroke-color': '#ffd23f', 'circle-stroke-width': 1.6, 'circle-stroke-opacity': 0.95 } });
      }
    },
    valores() {
      const cat = P.porId(), s = cat.leiloes.serie, aves = cat.aves.serie.especies['pinguim-de-magalhães'];
      const porano = Array.from({ length: s.ate - s.de + 1 }, (_, i) => Object.values(s.regimes).reduce((a, r) => a + r[i], 0));
      const F = FATOS || {};
      return {
        pocos: cat.pocos.n, plataformas: cat.plataformas.n, postos: cat.postos.n,
        aband: F.aband, prod: F.prod, aband_campos: F.aband_campos, prod_campos: F.prod_campos, cap_buzios: F.cap_buzios, presal: F.presal, top100: F.top100, produziram: F.produziram,
        lamina: F.lamina != null ? Math.round(F.lamina) : undefined, branca: F.branca,
        blocos: F.blocos_leilao, anos: F.anos_leilao, porano,
        marica: F.marica, marica_bi: F.marica_bi, producao: F.producao, extrativa: F.extrativa, producao_serie: F.producao_serie,
        razao: Math.round(aves[6] / aves[2]), pinguim: aves,
      };
    },
    camera: {
      angulares: ['bearing'],
      ler() {
        const m = mapa(), c = m.getCenter();
        return { centro: [c.lng, c.lat], zoom: m.getZoom() - ajusteZoom(), pitch: m.getPitch(), bearing: m.getBearing(),
          ano: window.__estado().ano, mes: window.__estado().mes || 0 };
      },
      por(c) {
        mapa().jumpTo({ center: c.centro, zoom: c.zoom + ajusteZoom(), pitch: c.pitch, bearing: c.bearing });
        const e = window.__estado();
        if (e.ligadas.includes('leiloes') && Math.round(ESC(c.ano)) !== e.ano && c.ano >= 1998) P.poeAno(Math.min(2026, Math.round(c.ano)));
        if (e.ligadas.includes('aves') && Math.round(ESC(c.mes)) !== e.mes) P.poeMes(lim(Math.round(c.mes), 0, 12));
      },
      sinais(c) {
        const m = mapa(), p = maplibregl.MercatorCoordinate.fromLngLat(c.centro), k = 2 ** c.zoom * 512 / innerWidth;
        return { perto: lim((c.zoom - 3.5) / 9, 0, 1), incl: lim(c.pitch / 75, 0, 1), rumo: (c.bearing * Math.PI) / 180, pos: [p.x * k, p.y * k] };
      },
    },
    elementos() {
      const m = mapa(), w = innerWidth, h = innerHeight;
      const CLASSE = { plataformas: 'plataforma', pocos: 'poco', refinarias: 'refinaria', postos: 'posto', aves: 'ave', fluxo: 'fluxo',
        dutos: 'duto', leiloes: 'leilao', campos: 'campo', upgn: 'refinaria', terminais_liq: 'refinaria' };
      const camadas = m.getStyle().layers.map((l) => l.id).filter((id) => /-(pt|line|fill|ponto|arco)$/.test(id) && CLASSE[id.replace(/-(pt|line|fill|ponto|arco|halo)$/, '')] && m.getLayoutProperty(id, 'visibility') !== 'none');
      const fs = m.queryRenderedFeatures({ layers: camadas }), els = [];
      for (let i = 0; i < fs.length && els.length < 3000; i++) {
        const f = fs[i], cl = CLASSE[f.source];
        if (!cl) continue;
        const g = f.geometry, xy = g.type === 'Point' ? g.coordinates : g.type === 'LineString' ? g.coordinates[g.coordinates.length >> 1] : g.type === 'Polygon' ? g.coordinates[0][0] : null;
        if (!xy) continue;
        const p = m.project(xy);
        if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue;
        els.push({ classe: cl, x: (p.x / w) * 2 - 1, y: p.y / h, peso: cl === 'plataforma' ? 3 : cl === 'fluxo' ? 2 : 1,
          // GeoJSON não tem id: o nome (e não a posição na lista, que muda com a ordem dos ladrilhos) fixa a nota
          id: f.id ?? (f.properties.nome != null ? `${f.properties.nome}|${f.properties.k ?? ''}` : i) });
      }
      return els;
    },
    aplicar(c) {
      for (const id of c.liga || []) if (!window.__estado().ligadas.includes(id)) P.liga(id, true);
      for (const id of c.desliga || []) if (window.__estado().ligadas.includes(id)) P.liga(id, false);
      if (c.tres != null && !!window.__estado().tres !== c.tres) P.modo3D(c.tres, { semVoo: true });
      if (c.aneis != null && mapa().getLayer('tour-aneis')) mapa().setLayoutProperty('tour-aneis', 'visibility', c.aneis ? 'visible' : 'none');
      document.getElementById('ficha').hidden = true;
    },
    estado: {
      salvar() {
        const e = window.__estado();
        return { ligadas: e.ligadas, ano: e.ano, mes: e.mes, tres: !!e.tres, cam: adaptador.camera.ler() };
      },
      restaurar(s, { fim }) {
        const agora = window.__estado().ligadas;
        for (const id of agora) if (!s.ligadas.includes(id)) P.liga(id, false);
        for (const id of s.ligadas) if (!agora.includes(id)) P.liga(id, true);
        if (mapa().getLayer('tour-aneis')) mapa().setLayoutProperty('tour-aneis', 'visibility', 'none');
        P.poeAno(s.ano); P.poeMes(s.mes);
        if (!!window.__estado().tres !== s.tres) P.modo3D(s.tres, { semVoo: true });
        if (!fim) adaptador.camera.por(s.cam);
      },
    },
    maos(on) {
      const m = mapa();
      // durante o filme o centro da câmera desconta a legenda e as faixas (no celular, mais)
      m.setPadding(on ? { top: 0, bottom: 0, left: 0, right: 0 } : { top: 0, bottom: Math.round(innerHeight * (innerWidth < 720 ? 0.26 : 0.14)), left: 0, right: 0 });
      for (const h of ['scrollZoom', 'boxZoom', 'dragPan', 'keyboard', 'doubleClickZoom', 'touchZoomRotate']) on ? m[h].enable() : m[h].disable();
      on ? m.dragRotate.enable() : m.dragRotate.disable();
    },
  };

  // ── som: mar fundo e máquina (ré menor, lento) ──
  const tema = {
    raizHz: 73.42, escala: [0, 3, 5, 7, 10], bpm: 72, sala: 4.2,
    bordao: [[0, 0, 'sine', 0.5], [7, 0, 'sine', 0.22], [0, 1, 'triangle', 0.07]],
    passo(K, { t, n, cam, raiz, vista, cam01 }) {
      const mx = vista.mix || {};
      // casa de máquinas: pulso grave abafado, mais forte perto das plataformas e refinarias
      const maq = (mx.plataforma || 0) + (mx.refinaria || 0) * 0.8;
      if (n % 4 === 0 && maq > 0.02) K.golpe(t, (0.12 + 0.3 * maq) * (0.3 + 0.7 * cam01.ritmo), { freq: 140, dec: 0.18, q: 0.7, envio: 0.15 });
      // sonar: um ping a cada compasso quando há plataforma à vista
      if (n % 16 === 8 && (mx.plataforma || 0) > 0.03) K.sino(K.hz(K.grau(7), 2), t, 0.12 + 0.25 * mx.plataforma, Math.sin(cam.rumo) * 0.4);
      // chiado do flare: perto e inclinado sobre as plataformas
      if (n % 8 === 0 && cam.perto > 0.6 && (mx.plataforma || 0) > 0.05) K.sopro(t, 0.9, 0.06 + 0.12 * cam.incl, { freq: 1800, ate: 3200 });
      if (n % 16 === 0) K.nota(K.hz(raiz, -1), t, 2.2, 0.55 * cam01.baixo + 0.02, { tipo: 'sine' });
    },
    vozes: {
      plataforma: (K, { t, freq, v, pan }) => K.nota(freq * 2, t, 1.6, v * 0.7, { tipo: 'sine', pan, brilho: 3, envio: 0.8 }),
      poco: (K, { t, freq, v, pan }) => K.nota(freq, t, 0.25, v * 0.5, { tipo: 'triangle', pan, brilho: 2 }),
      refinaria: (K, { t, freq, v, pan }) => K.nota(freq / 2, t, 0.5, v * 0.6, { tipo: 'square', pan, brilho: 1.2 }),
      posto: (K, { t, v, pan }) => K.golpe(t, v * 0.5, { pan, freq: 2600, dec: 0.04 }),
      ave: (K, { t, freq, v, pan }) => { K.nota(freq * 4, t, 0.12, v * 0.45, { tipo: 'sine', pan, brilho: 8 }); K.nota(freq * 5.04, t + 0.09, 0.1, v * 0.35, { tipo: 'sine', pan, brilho: 8 }); },
      fluxo: (K, { t, freq, v, pan }) => K.sino(freq * 4, t, v * 0.5, pan),
      duto: (K, { t, freq, v, pan }) => K.nota(freq, t, 0.9, v * 0.4, { tipo: 'triangle', pan, brilho: 1.5 }),
      leilao: (K, { t, freq, v, pan }) => K.nota(freq * 2, t, 0.3, v * 0.4, { tipo: 'triangle', pan, brilho: 4 }),
      campo: (K, { t, freq, v, pan }) => K.nota(freq, t, 1.2, v * 0.3, { tipo: 'sine', pan, brilho: 2 }),
    },
    cena(K, { t, i, raiz }) { K.sino(K.hz(raiz, 1), t, 0.45); K.sopro(t, 2.4, 0.22, { freq: 300, ate: 700 }); },
    fato(K, { t, v, freq }) { K.nota(freq / 2, t, 0.8 + v * 1.6, 0.5 + v * 0.4, { tipo: 'sine', brilho: 3 }); K.sino(freq * 2, t + 0.06, 0.35 + v * 0.3); },
    cadencia(K, { t }) { [4, 3, 1, 0].forEach((g, i) => K.nota(K.hz(K.grau(g), 1), t + i * 0.42, 1.1, 0.5, { tipo: 'sine' })); K.sino(K.hz(0), t + 1.7, 0.8); return 2.4; },
  };

  async function inicia() {
    // o motor confere o roteiro na criação: os números têm de estar aqui antes (fatos.json, ~5 KB)
    try { FATOS = await (await fetch('dados/' + P.cat().fatos)).json(); } catch (e) { console.error(e); return; }
    roteiro.find((c) => c.id === 'marica').kicker = { pt: `Maricá · ${P.janela('pt')} · ANP`, en: `Maricá · ${P.janela('en')} · ANP` };
    const som = (window.som = criaSom({ chave: 'petroleo-som', tema }));
    const tour = (window.tour = criaTour({ roteiro, adaptador, som, idiomas: LINGUA === 'en' ? ['en', 'pt'] : ['pt', 'en'] }));
    window.__roteiro = roteiro;
    window.__camera = (c) => adaptador.camera.por({ ...adaptador.camera.ler(), ...c });
    const bt = document.getElementById('btTour');
    bt.hidden = !!tour.invalido;
    bt.onclick = () => tour.iniciar();
    const bs = document.getElementById('btSom');
    bs.hidden = !!tour.invalido;
    let amb = false;
    bs.onclick = () => { amb = !amb; tour.ambiente(amb); bs.classList.toggle('mudo', !amb); bs.setAttribute('aria-pressed', amb); };
    const q = new URLSearchParams(location.search);
    if (q.get('tour')) {
      q.delete('tour'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
      tour.convida();
    }
  }
  document.addEventListener('mapa-pronto', inicia, { once: true });
})();
