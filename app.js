/* Petróleo — o mapa. Cada camada só baixa quando liga; PMTiles traz só os ladrilhos à vista. */
'use strict';
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const ESCURO = matchMedia('(prefers-color-scheme: dark)').matches;
const TOQUE = matchMedia('(pointer: coarse)').matches;
const CELULAR = matchMedia('(max-width: 720px)').matches;
const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n, d = 0) => n == null ? '—' : Number(n).toLocaleString(LOC, { maximumFractionDigits: d });
const BR = [[-74.5, -34.2], [-28.5, 6.0]];

const protocolo = new pmtiles.Protocol();
maplibregl.addProtocol('pmtiles', protocolo.tile);

// cores por camada (claro/escuro saem das variáveis do CSS quando faz sentido)
const C = {
  bacias: ESCURO ? '#5b6b7d' : '#8a96a0', setores: ESCURO ? '#3a4552' : '#b5bcc2',
  sismica2d: ESCURO ? '#3fa7d6' : '#2878a8', sismica3d: ESCURO ? '#3fa7d6' : '#2878a8', naosismico: '#8a7cf0',
  blocos: ESCURO ? '#e07a3f' : '#c25a1c', pad: '#f2a541', campos: css('--oleo'), campos_devolvidos: ESCURO ? '#6d6458' : '#9b9184',
  pocos: ESCURO ? '#9fd3ff' : '#1f5f99', plataformas: ESCURO ? '#ffffff' : '#111111', presal: css('--presal'),
  leiloes: css('--concessao'), oferta: '#5cc98a', devolvidos: '#7f8a94', judicializados: '#ff4d6d',
  dutos: css('--gas'), terminais_liq: '#26c6da', terminais_gnl: '#00e5ff',
  refinarias: '#ff5a36', upgn: '#ffd166', ppgn: '#ffbe0b', petroquimicas: '#c77dff', formuladores: '#adb5bd', solventes: '#8d99ae',
  etanol: '#7cb518', biodiesel: '#a7c957', biometano: '#55a630', postos: ESCURO ? '#e9e4d4' : '#5a5348',
  fluxo: css('--fluxo'), batimetria: ESCURO ? '#1b3550' : '#9db6c6', uf: css('--uf'),
};

// ordem de baixo para cima; cada camada da ANP vira uma ou mais camadas do MapLibre com prefixo `<id>`
const ORDEM = ['batimetria', 'uf-fill', 'bacias', 'setores', 'sismica3d', 'naosismico', 'sismica2d', 'oferta', 'devolvidos',
  'leiloes', 'blocos', 'pad', 'campos_devolvidos', 'campos', 'judicializados', 'presal', 'uf-line', 'dutos', 'fluxo-arco',
  'postos', 'pocos', 'etanol', 'biodiesel', 'biometano', 'formuladores', 'solventes', 'petroquimicas', 'upgn', 'ppgn',
  'terminais_liq', 'terminais_gnl', 'refinarias', 'plataformas', 'fluxo-ponto'];

const linhaZ = (a, b) => ['interpolate', ['linear'], ['zoom'], 3, a, 10, b];
function contorno(id, cor, w = [0.6, 1.6], tracejado) {
  const l = { id: `${id}-line`, type: 'line', paint: { 'line-color': cor, 'line-width': linhaZ(...w), 'line-opacity': 0.9 } };
  if (tracejado) l.paint['line-dasharray'] = tracejado;
  return l;
}
function preenche(id, cor, op = 0.18) { return { id: `${id}-fill`, type: 'fill', paint: { 'fill-color': cor, 'fill-opacity': op } }; }
function pontos(id, cor, r = [2.5, 7], extra = {}) {
  return { id: `${id}-pt`, type: 'circle', paint: { 'circle-color': cor, 'circle-radius': linhaZ(...r),
    'circle-stroke-color': ESCURO ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.9)', 'circle-stroke-width': 1, ...extra } };
}

const ESTILO = {
  batimetria: () => [{ id: 'batimetria-fill', type: 'fill', paint: { 'fill-antialias': false, 'fill-color':
    ['interpolate', ['linear'], ['coalesce', ['get', 'prof'], 0], 0, css('--mar0'), 200, C.batimetria, 3000, css('--mar1')],
    'fill-opacity': ESCURO ? 0.85 : 0.55 } }],
  uf: () => [{ id: 'uf-fill', type: 'fill', paint: { 'fill-color': css('--terra') } },
    { id: 'uf-line', type: 'line', paint: { 'line-color': C.uf, 'line-width': linhaZ(0.5, 1.2) } }],
  bacias: () => [preenche('bacias', C.bacias, 0.06), contorno('bacias', C.bacias, [0.5, 1.2], [3, 2])],
  setores: () => [contorno('setores', C.setores, [0.3, 0.8])],
  sismica2d: () => [{ id: 'sismica2d-line', type: 'line', paint: { 'line-color': C.sismica2d, 'line-width': linhaZ(0.3, 1), 'line-opacity': 0.35 } }],
  sismica3d: () => [preenche('sismica3d', C.sismica3d, 0.1), contorno('sismica3d', C.sismica3d, [0.3, 0.8])],
  naosismico: () => [preenche('naosismico', C.naosismico, 0.08), contorno('naosismico', C.naosismico, [0.3, 0.8])],
  blocos: () => [preenche('blocos', C.blocos, 0.22), contorno('blocos', C.blocos, [0.4, 1.2])],
  pad: () => [preenche('pad', C.pad, 0.35), contorno('pad', C.pad, [0.5, 1.2])],
  campos: () => [{ id: 'campos-fill', type: 'fill', paint: { 'fill-color': ['case', ['>', ['coalesce', ['get', 'bbl_dia'], 0], 0],
    ['interpolate', ['linear'], ['log10', ['max', 1, ['get', 'bbl_dia']]], 0, ESCURO ? '#5a3a10' : '#f1c27d', 3, '#d98a00', 5.6, ESCURO ? '#fff1b8' : '#7a3500'],
    ESCURO ? '#3a2e22' : '#d9cbb8'], 'fill-opacity': 0.75 } }, contorno('campos', C.campos, [0.4, 1.4])],
  campos_devolvidos: () => [contorno('campos_devolvidos', C.campos_devolvidos, [0.4, 1], [2, 2])],
  pocos: () => [{ id: 'pocos-pt', type: 'circle', paint: {
    'circle-color': ['case', ['==', ['get', 'situacao'], 'PRODUZINDO'], C.campos, ['==', ['get', 'situacao'], 'INJETANDO'], '#4fd1c5', C.pocos],
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, ['case', ['>', ['coalesce', ['get', 'bbl'], 0], 5e7], 2.2, 0.9],
      8, ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'bbl'], 0]], 0, 1.6, 15000, 9], 12, ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'bbl'], 0]], 0, 3, 15000, 18]],
    'circle-opacity': ['case', ['in', 'ABANDONADO', ['get', 'situacao']], 0.35, ['==', ['get', 'situacao'], 'ARRASADO'], 0.3, 0.85],
    'circle-stroke-width': 0 } }],
  // plataforma: ícone próprio (convés + torre + pernas), tamanho pela capacidade de processar petróleo
  plataformas: () => [{ id: 'plataformas-halo', type: 'circle', paint: { 'circle-color': C.campos, 'circle-opacity': 0.18, 'circle-blur': 0.6,
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'bbl_dia'], 0]], 0, 3, 450, 10],
      10, ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'bbl_dia'], 0]], 0, 8, 450, 26]] } },
  { id: 'plataformas-pt', type: 'symbol', layout: { 'icon-image': 'plataforma', 'icon-allow-overlap': true, 'icon-ignore-placement': true,
    'icon-size': ['interpolate', ['linear'], ['zoom'], 3, ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'bbl_dia'], 0]], 0, 0.28, 450, 0.5],
      10, ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'bbl_dia'], 0]], 0, 0.6, 450, 1.1]],
    'symbol-sort-key': ['coalesce', ['get', 'bbl_dia'], 0] } }],
  presal: () => [{ id: 'presal-fill', type: 'fill', paint: { 'fill-color': C.presal, 'fill-opacity': 0.05 } },
    contorno('presal', C.presal, [1.2, 2.4], [4, 2])],
  leiloes: () => [{ id: 'leiloes-fill', type: 'fill', paint: { 'fill-color': ['match', ['get', 'regime'], 'partilha', css('--partilha'), 'cessao', css('--cessao'), css('--concessao')],
    'fill-opacity': 0.35 } }, { id: 'leiloes-line', type: 'line', paint: { 'line-color': ['match', ['get', 'regime'], 'partilha', css('--partilha'), 'cessao', css('--cessao'), css('--concessao')], 'line-width': linhaZ(0.3, 1) } }],
  oferta: () => [preenche('oferta', C.oferta, 0.12), contorno('oferta', C.oferta, [0.5, 1.2], [2, 1.5])],
  devolvidos: () => [contorno('devolvidos', C.devolvidos, [0.3, 0.9], [1.5, 1.5])],
  judicializados: () => [preenche('judicializados', C.judicializados, 0.3), contorno('judicializados', C.judicializados, [0.5, 1.2])],
  dutos: () => [{ id: 'dutos-line', type: 'line', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: {
    'line-color': ['case', ['in', 'gas', ['get', 'classe']], css('--gas'), ESCURO ? '#c9a227' : '#7a5a00'],
    'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.6, 10, ['interpolate', ['linear'], ['coalesce', ['get', 'pol'], 8], 4, 1, 38, 5]],
    'line-opacity': ['case', ['in', 'escoamento', ['get', 'classe']], 0.55, 0.9] } }],
  postos: () => [pontos('postos', ['match', ['get', 'bandeira'], 'VIBRA ENERGIA S.A', '#1fa34a', 'IPIRANGA PRODUTOS DE PETRÓLEO S.A', '#f5c400',
    'RAIZEN S.A.', '#e2231a', 'BANDEIRA BRANCA', C.postos, '#4a90e2'], [0.8, 4], { 'circle-stroke-width': 0, 'circle-opacity': 0.75 })],
  fluxo: () => [{ id: 'fluxo-arco', type: 'line', filter: ['==', ['get', 'k'], 'arco'], layout: { 'line-cap': 'round' }, paint: {
    'line-color': ['interpolate', ['linear'], ['get', 'rank'], 1, C.fluxo, 30, ESCURO ? '#ff8a5c' : '#e0603a'], 'line-opacity': 0.9, 'line-dasharray': [0, 4, 3],
    'line-width': ['interpolate', ['linear'], ['zoom'], 3, ['interpolate', ['linear'], ['sqrt', ['get', 'total']], 0, 0.5, 47000, 7],
      9, ['interpolate', ['linear'], ['sqrt', ['get', 'total']], 0, 1, 47000, 16]] } },
  { id: 'fluxo-ponto', type: 'circle', filter: ['!=', ['get', 'k'], 'arco'], paint: {
    'circle-color': ['case', ['==', ['get', 'k'], 'origem'], 'transparent', C.fluxo],
    'circle-stroke-color': C.fluxo, 'circle-stroke-width': ['case', ['==', ['get', 'k'], 'origem'], 1.5, 0],
    'circle-radius': ['case', ['==', ['get', 'k'], 'origem'], ['interpolate', ['linear'], ['sqrt', ['get', 'peso']], 0, 4, 2000, 22],
      ['interpolate', ['linear'], ['sqrt', ['get', 'total']], 0, 1, 47000, 14]],
    'circle-opacity': ['case', ['==', ['get', 'k'], 'origem'], 1, 0.75] } }],
};
for (const id of ['terminais_liq', 'terminais_gnl', 'upgn', 'ppgn', 'petroquimicas', 'formuladores', 'solventes', 'etanol', 'biodiesel', 'biometano'])
  ESTILO[id] = () => [pontos(id, C[id], [2.5, 7])];
ESTILO.refinarias = () => [pontos('refinarias', C.refinarias, [4, 12], { 'circle-radius': ['interpolate', ['linear'], ['zoom'],
  3, ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'bpd'], 0]], 0, 3, 650, 9], 10, ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'bpd'], 0]], 0, 6, 650, 20]] })];

// campos mostrados na ficha, por camada (o resto das propriedades fica de fora)
const FICHA = {
  pocos: ['operador', 'campo', 'bacia', 'tm', 'tipo', 'situacao', 'ano', 'prof', 'lamina', 'bbl', 'gas', 'ultimo'],
  campos: ['operador', 'bacia', 'etapa', 'fluido', 'ambiente', 'descoberta', 'inicio', 'bbl_dia', 'gas_dia', 'pre_sal'],
  plataformas: ['tipo', 'operador', 'dono', 'lamina', 'bbl_dia', 'gas_dia', 'ano', 'campos'],
  blocos: ['operador', 'bacia', 'rodada', 'ano', 'ambiente'], leiloes: ['rotulo', 'ano', 'regime', 'bacia'],
  dutos: ['classe', 'operador', 'fluido', 'km', 'pol'], postos: ['bandeira', 'tipo', 'municipio', 'uf'],
  fluxo: ['royalties', 'pe', 'total', 'rank'],
};
const NUMERO = new Set(['bbl', 'gas', 'bbl_dia', 'gas_dia', 'prof', 'lamina', 'km2', 'km', 'm3', 'bpd', 'm3_dia', 'royalties', 'pe', 'total']);

let mapa, CAT, porId = {};
const estado = { ligadas: new Set(), ano: 2025, animando: 0 };
window.__estado = () => ({ ligadas: [...estado.ligadas].sort(), ano: estado.ano,
  camera: mapa && { centro: mapa.getCenter().toArray(), zoom: mapa.getZoom(), pitch: mapa.getPitch(), bearing: mapa.getBearing() } });

function url(arq) { return new URL('dados/' + arq, location.href).href; }
function primeiraAcima(lid) {
  const i = ORDEM.findIndex((o) => lid.startsWith(o));
  for (const o of ORDEM.slice(i + 1)) {
    const hit = mapa.getStyle().layers.find((l) => l.id.startsWith(o));
    if (hit) return hit.id;
  }
  return undefined;
}

function liga(id, on = true) {
  const c = porId[id];
  if (!c) return;
  if (on) {
    if (!mapa.getSource(id)) {
      if (c.saida === 'pmtiles') mapa.addSource(id, { type: 'vector', url: 'pmtiles://' + url(c.arquivo), promoteId: undefined });
      else mapa.addSource(id, { type: 'geojson', data: url(c.arquivo) });
    }
    for (const l of ESTILO[id]()) {
      if (mapa.getLayer(l.id)) { mapa.setLayoutProperty(l.id, 'visibility', 'visible'); continue; }
      const spec = { ...l, source: id, layout: { ...(l.layout || {}), visibility: 'visible' } };
      if (c.saida === 'pmtiles') spec['source-layer'] = id;
      if (id === 'leiloes') spec.filter = filtroAno();
      mapa.addLayer(spec, primeiraAcima(l.id));
    }
    estado.ligadas.add(id);
  } else {
    for (const l of ESTILO[id]()) if (mapa.getLayer(l.id)) mapa.setLayoutProperty(l.id, 'visibility', 'none');
    estado.ligadas.delete(id);
  }
  const b = document.querySelector(`.cam[data-id="${id}"]`);
  if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  if (id === 'leiloes') document.getElementById('tempo').hidden = !on;
  if (id === 'fluxo') on ? anima() : null;
}

function filtroAno() { return ['<=', ['coalesce', ['get', 'ano'], 2026], estado.ano]; }
function poeAno(a) {
  estado.ano = a;
  document.getElementById('tempo-ano').textContent = a;
  document.getElementById('tempo-rng').value = a;
  for (const l of ['leiloes-fill', 'leiloes-line']) if (mapa.getLayer(l)) mapa.setFilter(l, filtroAno());
}

// o traço anda no arco: a sequência de dasharray dá a ilusão do dinheiro correndo
const PASSOS = [[0, 4, 3], [0.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, 0.5], [3, 4, 0],
  [0, 0.5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, 0.5]];
function anima() {
  if (QUIETO || estado.animando) return;
  let i = 0, ult = 0;
  const passo = (ts) => {
    if (!estado.ligadas.has('fluxo') || !mapa.getLayer('fluxo-arco')) { estado.animando = 0; return; }
    if (ts - ult > 60) { mapa.setPaintProperty('fluxo-arco', 'line-dasharray', PASSOS[i = (i + 1) % PASSOS.length]); ult = ts; }
    estado.animando = requestAnimationFrame(passo);
  };
  estado.animando = requestAnimationFrame(passo);
}

function valor(k, v) {
  if (v == null || v === '') return null;
  if (k === 'tm') return t(v);
  if (k === 'pre_sal') return v ? t('sim') : t('nao');
  if (k === 'classe' || k === 'regime') return t(v);
  if (k === 'campos') return String(v).replace(/\(\d\d\/\d\d\/\d{4}\)/g, '').split(/\s*,\s*/).filter(Boolean).slice(0, 12).join(', ');
  if (NUMERO.has(k) && typeof v === 'number') return fmt(v);
  return String(v);
}
function abreFicha(f) {
  const id = f.source, c = porId[id], p = f.properties;
  const titulo = p.nome || p.projeto || p.rotulo || c[LINGUA] || c.pt;
  const chaves = FICHA[id] || Object.keys(p).filter((k) => !['nome', 'k', 'origem'].includes(k));
  let corpo = `<div class="kicker">${c[LINGUA] || c.pt}</div><h3>${esc(titulo)}</h3>`;
  if (id === 'fluxo' && p.k === 'origem') {
    corpo = `<div class="kicker">${c[LINGUA] || c.pt}</div><h3>${p.uf} · ${p.amb}</h3><p class="mais">${t('fluxo_nota')}</p>`;
  } else {
    if (id === 'fluxo') corpo = `<div class="kicker">${c[LINGUA] || c.pt} · ${t('janela')}</div><h3>${esc(p.nome)} · ${p.uf}</h3>` +
      `<div class="barra" style="width:${Math.max(2, 100 * Math.sqrt(p.total / porId.fluxo.total) * 3)}%"></div>`;
    corpo += '<dl>' + chaves.map((k) => [k, valor(k, p[k])]).filter(([, v]) => v != null)
      .map(([k, v]) => `<dt>${t('f_' + k)}</dt><dd>${esc(v)}</dd>`).join('') + '</dl>';
    if (id === 'fluxo') corpo += `<p class="mais">${fmt(100 * p.total / porId.fluxo.total, 1)}% ${t('de_total')}. ${t('fluxo_nota')}</p>`;
  }
  document.getElementById('ficha-corpo').innerHTML = corpo;
  document.getElementById('ficha').hidden = false;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

// ícone por grupo (traço fino, desenhado aqui)
const ICONE = {
  ep: '<path d="M8 21l4-17 4 17M9.5 14h5M10.6 9.5h2.8M5 21h14"/>',
  dinheiro: '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.2c-.6-.8-1.5-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1.1 1.6 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-1.9-.4-2.5-1.2M12 6.5v11"/>',
  leiloes: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4z"/><path d="M14.5 16.5l2 2 3.5-4"/>',
  infra: '<path d="M3 9h6a3 3 0 0 1 3 3v0a3 3 0 0 0 3 3h6M3 6v6M21 12v6"/>',
  refino: '<path d="M3 21V11l5 3V11l5 3V6h3v15zM16 9h4v12M18 6V3"/>',
  bio: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14zM5 19l7-7"/>',
  abast: '<path d="M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16M4 21h11M7.5 7h4M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
  base: '<path d="M3 15c3-3 5 3 9 0s6 3 9 0M3 10c3-3 5 3 9 0s6 3 9 0"/>',
};
// legendas: só onde a cor diz alguma coisa
const LEG = () => ({
  pocos: [[C.campos, LINGUA === 'pt' ? 'produzindo' : 'producing'], ['#4fd1c5', LINGUA === 'pt' ? 'injetando' : 'injecting'],
    [C.pocos, LINGUA === 'pt' ? 'outros · tamanho = petróleo produzido' : 'other · size = oil produced']],
  postos: [['#1fa34a', 'Vibra'], ['#f5c400', 'Ipiranga'], ['#e2231a', 'Raízen'], [C.postos, LINGUA === 'pt' ? 'bandeira branca' : 'unbranded'], ['#4a90e2', LINGUA === 'pt' ? 'outras' : 'other']],
  dutos: [[css('--gas'), LINGUA === 'pt' ? 'gás' : 'gas', 'l'], [ESCURO ? '#c9a227' : '#7a5a00', LINGUA === 'pt' ? 'petróleo e derivados' : 'oil and products', 'l']],
  campos: [[`linear-gradient(90deg, ${ESCURO ? '#5a3a10' : '#f1c27d'}, #d98a00, ${ESCURO ? '#fff1b8' : '#7a3500'})`, LINGUA === 'pt' ? 'produção 2023, de pouco a muito' : '2023 output, low to high', 'g']],
  fluxo: [[`linear-gradient(90deg, ${C.fluxo}, ${ESCURO ? '#ff8a5c' : '#e0603a'})`, LINGUA === 'pt' ? 'largura = R$ recebido · 30 maiores' : 'width = R$ received · top 30', 'g']],
  plataformas: [[C.plataformas, LINGUA === 'pt' ? 'tamanho = capacidade de petróleo' : 'size = oil capacity']],
});
function legenda(id) {
  const l = LEG()[id];
  if (!l) return '';
  return `<div class="leg">${l.map(([c, txt, k]) => `<span><i class="${k || ''}" style="--c:${c}"></i>${txt}</span>`).join('')}</div>`;
}

function painel() {
  const nav = document.getElementById('camadas');
  const grupos = CAT.grupos.filter((g) => CAT.camadas.some((c) => c.grupo === g.id));
  nav.innerHTML = grupos.map((g) => `<section class="grupo"><h2><svg viewBox="0 0 24 24" aria-hidden="true">${ICONE[g.id] || ''}</svg>${g[LINGUA] || g.pt}</h2>` +
    CAT.camadas.filter((c) => c.grupo === g.id).map((c) => {
      const forma = c.tipo === 'ponto' ? 'ponto' : (c.tipo === 'linha' || c.tipo === 'fluxo') ? 'linha' : '';
      return `<button class="cam" data-id="${c.id}" aria-pressed="false" style="--c:${C[c.id] || css('--accent')}">` +
        `<i class="sw ${forma}"></i><span class="nome">${c[LINGUA] || c.pt}</span><span class="n">${fmt(c.n)}</span></button>` + legenda(c.id);
    }).join('') + '</section>').join('');
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('.cam');
    if (b) liga(b.dataset.id, !estado.ligadas.has(b.dataset.id));
  });
}

function gaveta() {
  const lado = document.getElementById('lado');
  if (CELULAR) lado.classList.add('recolhido');
  document.getElementById('puxador').addEventListener('click', () => lado.classList.toggle('recolhido'));
  const vv = () => document.documentElement.style.setProperty('--vvh', (visualViewport ? visualViewport.height : innerHeight) + 'px');
  vv(); (window.visualViewport || window).addEventListener('resize', vv);
}

function iconePlataforma() {
  const n = 64, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const g = cv.getContext('2d'), cor = C.plataformas, borda = ESCURO ? '#000' : '#fff';
  g.lineJoin = 'round'; g.lineCap = 'round';
  const traco = (w, c, f) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); f(); g.stroke(); };
  const desenho = () => { g.moveTo(14, 36); g.lineTo(50, 36); g.moveTo(20, 36); g.lineTo(14, 58); g.moveTo(44, 36); g.lineTo(50, 58);
    g.moveTo(32, 36); g.lineTo(32, 58); g.moveTo(26, 36); g.lineTo(26, 12); g.lineTo(34, 12); g.moveTo(40, 36); g.lineTo(40, 22); };
  traco(11, borda, desenho); traco(5, cor, desenho);
  g.fillStyle = C.campos; g.beginPath(); g.arc(34, 9, 5, 0, 7); g.fill();   // a chama do flare
  return g.getImageData(0, 0, n, n);
}

// realce: anel ao passar o mouse e auréola no selecionado (pontos); contorno para polígonos e linhas
const MARCAS = { hover: null, sel: null };
function realce() {
  mapa.addSource('realce', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  const pt = ['==', ['geometry-type'], 'Point'];
  mapa.addLayer({ id: 'realce-aureola', type: 'circle', source: 'realce', filter: ['all', pt, ['==', ['get', 'm'], 'sel']],
    paint: { 'circle-radius': 18, 'circle-color': ['get', 'c'], 'circle-opacity': 0.22, 'circle-blur': 0.5 } });
  mapa.addLayer({ id: 'realce-anel', type: 'circle', source: 'realce', filter: pt, paint: {
    'circle-radius': ['case', ['==', ['get', 'm'], 'sel'], 11, 9], 'circle-color': 'transparent',
    'circle-stroke-color': ['case', ['==', ['get', 'm'], 'sel'], ['get', 'c'], css('--ink')],
    'circle-stroke-width': ['case', ['==', ['get', 'm'], 'sel'], 2.5, 1.5], 'circle-stroke-opacity': 0.95 } });
  mapa.addLayer({ id: 'realce-linha', type: 'line', source: 'realce', filter: ['!', pt], layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': ['case', ['==', ['get', 'm'], 'sel'], ['get', 'c'], css('--ink')], 'line-width': ['case', ['==', ['get', 'm'], 'sel'], 3, 1.8], 'line-opacity': 0.9 } });
}
function marca(tipo, f) {
  MARCAS[tipo] = f ? { type: 'Feature', geometry: f.geometry, properties: { m: tipo, c: f.source === 'fluxo' ? C.fluxo : css('--accent') } } : null;
  const src = mapa.getSource('realce');
  if (!src) return;
  src.setData({ type: 'FeatureCollection', features: [MARCAS.hover, MARCAS.sel].filter(Boolean) });
  for (const l of ['realce-aureola', 'realce-anel', 'realce-linha']) if (mapa.getLayer(l)) mapa.moveLayer(l);
}
// entre vários candidatos sob o cursor, o ponto mais perto ganha; polígono só se não houver ponto
function maisPerto(fs, p) {
  let melhor = null, d = Infinity;
  for (const f of fs) {
    if (f.layer.id.startsWith('realce')) continue;
    if (f.geometry.type === 'Point') {
      const q = mapa.project(f.geometry.coordinates), dd = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
      if (dd < d) { d = dd; melhor = f; }
    } else if (!melhor) melhor = f;
  }
  return melhor;
}

function textos() {
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-ta]')) el.setAttribute('aria-label', t(el.dataset.ta));
  document.getElementById('notas-corpo').innerHTML = t('notas');
  for (const b of document.querySelectorAll('#linguas button')) b.setAttribute('aria-pressed', b.dataset.l === LINGUA);
}
function canto() {
  const notas = document.getElementById('notas'), bt = document.getElementById('btNotas');
  const abre = (on) => { notas.classList.toggle('aberto', on); bt.setAttribute('aria-expanded', on); if (on) document.getElementById('ficha').hidden = true; };
  bt.addEventListener('click', () => abre(!notas.classList.contains('aberto')));
  notas.querySelector('.fecha').addEventListener('click', () => abre(false));
  // trocar idioma não recarrega: muda a URL e redesenha painel, notas e ficha
  document.getElementById('linguas').addEventListener('click', (e) => {
    const l = e.target.closest('button')?.dataset.l;
    if (!l || l === LINGUA) return;
    const u = new URL(location.href); u.searchParams.set('lang', l);
    location.replace(u.href);
  });
}

async function inicia() {
  textos(); gaveta(); canto();
  CAT = window.__CAT || await (await fetch('dados/camadas.json')).json();
  for (const c of CAT.camadas) porId[c.id] = c;
  const anos = CAT.camadas.find((c) => c.id === 'leiloes') ? 2025 : 2025;
  painel();
  mapa = new maplibregl.Map({
    container: 'mapa', bounds: BR, fitBoundsOptions: { padding: CELULAR ? { top: 20, bottom: 110, left: 10, right: 10 } : { top: 30, bottom: 30, left: 340, right: 30 } },
    style: { version: 8, sources: {}, layers: [{ id: 'fundo', type: 'background', paint: { 'background-color': css('--mar1') } }] },
    hash: 'v', attributionControl: { compact: true, customAttribution: 'ANP · IBGE' }, maxZoom: 14, minZoom: 2,
    pixelRatio: Math.min(devicePixelRatio || 1, 2), dragRotate: false, pitchWithRotate: false, fadeDuration: 0,
    cancelPendingTileRequestsWhileZooming: true,
  });
  mapa.touchZoomRotate.disableRotation();
  window.mapa = mapa;
  mapa.on('load', () => {
    realce();
    mapa.addImage('plataforma', iconePlataforma(), { pixelRatio: 2 });
    for (const c of CAT.camadas) if (c.ligada) liga(c.id, true);
    const tour = new URLSearchParams(location.search).get('tour');
    document.dispatchEvent(new CustomEvent('mapa-pronto', { detail: { tour } }));
  });
  const interativas = () => mapa.getStyle().layers.map((l) => l.id).filter((id) => !/^(fundo|batimetria|uf-|bacias-fill|setores|sismica2d|presal-fill|realce|plataformas-halo)/.test(id) && mapa.getLayoutProperty(id, 'visibility') !== 'none');
  mapa.on('click', (e) => {
    const r = TOQUE ? 12 : 5;
    const fs = mapa.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: interativas() });
    const f = maisPerto(fs, e.point);
    if (f) { abreFicha(f); marca('sel', f); } else { document.getElementById('ficha').hidden = true; marca('sel', null); }
  });
  if (!TOQUE) {
    let pend = 0;
    mapa.on('mousemove', (e) => {
      if (pend) return;
      pend = requestAnimationFrame(() => {
        pend = 0;
        const r = 8;
        const f = maisPerto(mapa.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: interativas() }), e.point);
        mapa.getCanvas().style.cursor = f ? 'pointer' : '';
        marca('hover', f);
      });
    });
    mapa.getCanvas().addEventListener('mouseleave', () => marca('hover', null));
  }
  document.querySelector('#ficha .fecha').addEventListener('click', () => { document.getElementById('ficha').hidden = true; marca('sel', null); });
  document.getElementById('btn-casa').addEventListener('click', () => mapa.fitBounds(BR, { padding: CELULAR ? { top: 20, bottom: 110, left: 10, right: 10 } : { top: 30, bottom: 30, left: 340, right: 30 } }));
  const rng = document.getElementById('tempo-rng');
  rng.max = anos;
  rng.addEventListener('input', () => poeAno(+rng.value));
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || document.body.classList.contains('em-tour')) return;
    document.getElementById('ficha').hidden = true; marca('sel', null);
    document.getElementById('notas').classList.remove('aberto'); document.getElementById('btNotas').setAttribute('aria-expanded', false);
  });
}
window.petroleo = { liga, poeAno, porId: () => porId, C, abreFicha };
inicia();
