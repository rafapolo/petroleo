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
  etanol: '#d4e157', biodiesel: '#2ecc71', biometano: '#0fa3a3', aves: '#e8eef5', postos: ESCURO ? '#e9e4d4' : '#5a5348',
  fluxo: css('--fluxo'), fluxo2: ESCURO ? '#8a6410' : '#6b4e00', incidentes: '#ff4d6d', termeletricas: '#ff8c42', entrega: '#4cc9f0', compressao: '#f72585', distribuicao: ESCURO ? '#8ecae6' : '#23779b', municipios: ESCURO ? '#3a424c' : '#a9aeaa', batimetria: ESCURO ? '#1b3550' : '#9db6c6', uf: css('--uf'),
};

// ordem de baixo para cima; cada camada da ANP vira uma ou mais camadas do MapLibre com prefixo `<id>`
const ORDEM = ['batimetria', 'uf-fill', 'municipios-line', 'bacias', 'setores', 'sismica3d', 'naosismico', 'sismica2d', 'oferta', 'devolvidos',
  'leiloes', 'blocos', 'pad', 'campos_devolvidos', 'campos', 'judicializados', 'presal', 'uf-line', 'distribuicao', 'dutos', 'fluxo-arco',
  'postos', 'pocos', 'incidentes', 'entrega', 'compressao', 'etanol', 'biodiesel', 'biometano', 'formuladores', 'solventes', 'petroquimicas', 'upgn', 'ppgn', 'termeletricas',
  'terminais_liq', 'terminais_gnl', 'refinarias', 'plataformas', 'fluxo-ponto', 'municipios-nome'];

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
    ['interpolate', ['linear'], ['coalesce', ['get', 'prof'], 0], 0, css('--mar0'), 200, C.batimetria, 3000, css('--mar1'), 6750, css('--mar2')],
    'fill-opacity': ESCURO ? 0.85 : 0.55 } }],
  uf: () => [{ id: 'uf-fill', type: 'fill', paint: { 'fill-color': css('--terra') } },
    { id: 'uf-line', type: 'line', paint: { 'line-color': C.uf, 'line-width': linhaZ(0.5, 1.2) } }],
  bacias: () => [preenche('bacias', C.bacias, 0.12), contorno('bacias', C.bacias, [0.9, 2], [3, 2])],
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
    'line-color': ['interpolate', ['linear'], ['get', 'rank'], 1, C.fluxo, 30, C.fluxo2], 'line-opacity': 0.95, 'line-dasharray': [0, 4, 3],
    'line-width': ['interpolate', ['linear'], ['zoom'], 3, ['interpolate', ['linear'], ['sqrt', ['get', 'total']], 0, 0.5, 47000, 7],
      9, ['interpolate', ['linear'], ['sqrt', ['get', 'total']], 0, 1, 47000, 16]] } },
  { id: 'fluxo-ponto', type: 'circle', filter: ['!=', ['get', 'k'], 'arco'], paint: {
    'circle-color': ['case', ['==', ['get', 'k'], 'origem'], 'transparent', C.fluxo],
    'circle-stroke-color': C.fluxo, 'circle-stroke-width': ['case', ['==', ['get', 'k'], 'origem'], 1.5, 0],
    'circle-radius': ['case', ['==', ['get', 'k'], 'origem'], ['interpolate', ['linear'], ['sqrt', ['get', 'peso']], 0, 4, 2000, 22],
      ['interpolate', ['linear'], ['sqrt', ['get', 'total']], 0, 1, 47000, 14]],
    'circle-opacity': ['case', ['==', ['get', 'k'], 'origem'], 1, 0.75] } }],
};
// municípios: contorno fino (k='a') e o nome na sede (k='p'); capitais a partir do zoom 5, os demais do 8
ESTILO.municipios = () => [{ id: 'municipios-line', type: 'line', filter: ['==', ['get', 'k'], 'a'], paint: {
  'line-color': C.municipios, 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.2, 10, 0.9], 'line-opacity': 0.8 } },
{ id: 'municipios-nome', type: 'symbol', filter: ['all', ['==', ['get', 'k'], 'p'], ['any', ['has', 'cap'], ['>=', ['zoom'], 8]]], layout: {
  'text-field': ['get', 'nome'], 'text-font': ['Noto Sans Regular'], 'symbol-sort-key': ['case', ['has', 'cap'], 0, 1],
  'text-size': ['interpolate', ['linear'], ['zoom'], 5, ['case', ['has', 'cap'], 11, 9], 10, ['case', ['has', 'cap'], 14, 12]],
  'text-padding': 4, 'text-max-width': 8 }, paint: {
  'text-color': css('--ink2'), 'text-halo-color': css('--terra'), 'text-halo-width': 1.4 } }];
const ESPECIE = { 'pinguim-de-magalhães': '#f4f7fb', 'pardela-sombria': '#7fb3ff', 'albatroz-de-nariz-amarelo': '#ffd166',
  'pardela-preta': '#b08cff', 'albatroz-de-sobrancelha': '#ff9f68', 'trinta-réis-boreal': '#64e3c1', 'pardela-de-barrete': '#5aa9e6',
  'pardela-de-bico-amarelo': '#f6c945', 'petrel-gigante': '#c9a37e', 'albatroz-errante': '#ff6b9a' };
ESTILO.aves = () => [{ id: 'aves-pt', type: 'circle', paint: {
  'circle-color': ['match', ['get', 'nome'], ...Object.entries(ESPECIE).flat(), '#ccc'],
  'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 1.6, 8, 3.5, 12, 6], 'circle-opacity': 0.8,
  'circle-stroke-width': 0.6, 'circle-stroke-color': ESCURO ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.8)' } }];
for (const id of ['terminais_liq', 'terminais_gnl', 'upgn', 'ppgn', 'petroquimicas', 'formuladores', 'solventes', 'etanol', 'biodiesel', 'biometano'])
  ESTILO[id] = () => [pontos(id, C[id], [2.5, 7])];
for (const id of ['entrega', 'compressao']) ESTILO[id] = () => [pontos(id, C[id], [2.2, 6],
  { 'circle-opacity': ['case', ['in', ['coalesce', ['get', 'situacao'], ''], ['literal', ['Previsto', 'Indicativo']]], 0.25, 1] })];
ESTILO.distribuicao = () => [{ id: 'distribuicao-line', type: 'line', paint: { 'line-color': C.distribuicao, 'line-width': linhaZ(0.5, 1.6), 'line-opacity': 0.8 } }];
// incidente: cor = o que aconteceu, tamanho = gravidade informada
const INC = { fogo: '#ff5a36', pessoas: '#ff2e7e', vazamento: '#7b61ff', poco: '#2aa6a1', queda: '#f2a541', parada: '#8d99ae', outro: '#b9a38a' };
const corInc = ['match', ['get', 'cat'], ...Object.entries(INC).flat(), '#999'];
ESTILO.incidentes = () => [{ id: 'incidentes-pt', type: 'circle', paint: { 'circle-color': corInc, 'circle-opacity': 0.7,
  'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, ['match', ['get', 'grav'], 'grave', 2.6, 'moderado', 1.6, 1], 10, ['match', ['get', 'grav'], 'grave', 10, 'moderado', 6, 3.2]],
  'circle-stroke-width': ['case', ['has', 'mortes'], 1.6, 0], 'circle-stroke-color': css('--ink') } }];
// termelétrica: cor = combustível, tamanho = potência, vazada = prevista
const COMB = () => ({ gas: ESCURO ? '#06d6a0' : '#0a9b74', oleo: ESCURO ? '#c9a227' : '#7a5a00', carvao: ESCURO ? '#9aa0a6' : '#3c4043', outro: '#a78bfa' });
const corComb = () => { const k = COMB(); return ['case', ['in', 'Gás Natural', ['get', 'combustivel']], k.gas, ['in', 'Óleo', ['get', 'combustivel']], k.oleo,
  ['in', 'Carvão', ['get', 'combustivel']], k.carvao, k.outro]; };
const raioMW = (a, b) => ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'mw'], 0]], 0, a, 40, b];
ESTILO.termeletricas = () => [pontos('termeletricas', corComb(), [4, 12], { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, raioMW(2, 9), 10, raioMW(4, 22)],
  'circle-opacity': ['case', ['==', ['get', 'situacao'], 'prevista'], 0.12, 0.85], 'circle-stroke-color': corComb(), 'circle-stroke-width': 1.5 })];
ESTILO.refinarias = () => [pontos('refinarias', C.refinarias, [4, 12], { 'circle-radius': ['interpolate', ['linear'], ['zoom'],
  3, ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'bpd'], 0]], 0, 3, 650, 9], 10, ['interpolate', ['linear'], ['sqrt', ['coalesce', ['get', 'bpd'], 0]], 0, 6, 650, 20]] })];

// campos mostrados na ficha, por camada (o resto das propriedades fica de fora)
const FICHA = {
  pocos: ['operador', 'campo', 'bacia', 'tm', 'tipo', 'situacao', 'ano', 'prof', 'lamina', 'bbl', 'gas', 'ultimo'],
  campos: ['operador', 'bacia', 'etapa', 'fluido', 'ambiente', 'descoberta', 'inicio', 'bbl_dia', 'pre_sal'],
  incidentes: ['cat', 'det', 'grav', 'ano', 'empresa', 'mortes', 'feridos'], termeletricas: ['combustivel', 'mw', 'situacao', 'ano', 'dono'],
  plataformas: ['tipo', 'operador', 'dono', 'lamina', 'bbl_dia', 'gas_dia', 'ano', 'campos'],
  blocos: ['operador', 'bacia', 'rodada', 'ano', 'ambiente'], leiloes: ['rotulo', 'ano', 'regime', 'bacia'],
  dutos: ['classe', 'operador', 'fluido', 'km', 'pol'], postos: ['bandeira', 'tipo', 'municipio', 'uf'],
  fluxo: ['royalties', 'pe', 'total', 'rank'],
  aves: ['especie', 'mes', 'ano', 'n', 'conjunto'],
};
const NUMERO = new Set(['bbl', 'gas', 'bbl_dia', 'gas_dia', 'prof', 'lamina', 'km2', 'km', 'm3', 'bpd', 'm3_dia', 'royalties', 'pe', 'total', 'mw', 'mmm3d', 'mortes', 'feridos']);

let mapa, CAT, porId = {};
const estado = { ligadas: new Set(), ano: 2026, mes: 0, inc: 0, animando: 0 };
window.__estado = () => ({ ligadas: [...estado.ligadas].sort(), ano: estado.ano, mes: estado.mes, tres: !!estado.tres,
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

// o mar (batimetria da ANP, de 20 a 6.750 m) é o chão do mapa, não uma camada: sempre ligado e fora do painel
const FIXAS = new Set(['batimetria']);
function liga(id, on = true) {
  const c = porId[id];
  if (!c || (!on && FIXAS.has(id))) return;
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
      if (id === 'aves') spec.filter = filtroMes();
      if (id === 'incidentes') spec.filter = filtroInc();
      mapa.addLayer(spec, primeiraAcima(l.id));
    }
    estado.ligadas.add(id);
  } else {
    for (const l of ESTILO[id]()) if (mapa.getLayer(l.id)) mapa.setLayoutProperty(l.id, 'visibility', 'none');
    estado.ligadas.delete(id);
  }
  const b = document.querySelector(`.cam[data-id="${id}"]`);
  if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  if (id === 'leiloes' || id === 'aves' || id === 'incidentes') Linha.camada(id, on);
  if (on) topo();
  if (tres && estado.tres) terra3D(id, on);
  if (id === 'fluxo') on ? anima() : null;
}

function topo() {
  for (const l of ['plataformas-3d', 'realce-aureola', 'realce-anel', 'realce-linha']) if (mapa.getLayer(l)) mapa.moveLayer(l);
}
function filtroInc() { return estado.inc ? ['==', ['get', 'ano'], estado.inc] : true; }
function poeInc(a) {
  estado.inc = a;
  if (mapa.getLayer('incidentes-pt')) mapa.setFilter('incidentes-pt', filtroInc());
  Linha.desenha();
}
function filtroMes() { return estado.mes ? ['==', ['get', 'mes'], estado.mes] : true; }
function filtroAno() { return ['<=', ['coalesce', ['get', 'ano'], 2026], estado.ano]; }
function poeAno(a) {
  estado.ano = a;
  for (const l of ['leiloes-fill', 'leiloes-line']) if (mapa.getLayer(l)) mapa.setFilter(l, filtroAno());
  Linha.desenha();
}
function poeMes(m) {
  estado.mes = m;
  if (mapa.getLayer('aves-pt')) mapa.setFilter('aves-pt', filtroMes());
  Linha.desenha();
}

// ── linha do tempo: um controle para as camadas que têm tempo; histograma = controle ──
const Linha = (() => {
  const el = document.getElementById('linha'), cv = document.getElementById('ln-hist'), trilho = el.querySelector('.ln-trilho');
  const rng = document.getElementById('ln-range'), cursor = document.getElementById('ln-cursor');
  const abas = el.querySelector('.ln-abas'), tudo = document.getElementById('ln-tudo'), play = document.getElementById('ln-play');
  const ativas = []; let modo = null, toca = 0;
  const mesNome = (m, f = 'long') => new Date(2000, m - 1, 1).toLocaleString(LOC, { month: f });
  const MODOS = {
    leiloes: {
      rot: () => (LINGUA === 'pt' ? 'Leilões' : 'Rounds'),
      n: () => { const s = porId.leiloes.serie; return s.ate - s.de + 1; },
      idx: () => estado.ano - porId.leiloes.serie.de,
      poe: (i) => poeAno(porId.leiloes.serie.de + i),
      barras: () => { const s = porId.leiloes.serie; return ['concessao', 'partilha', 'cessao'].map((r) => [css('--' + r), s.regimes[r]]); },
      aceso: (i, k) => i <= k,
      data: () => String(estado.ano),
      stats: () => {
        const s = porId.leiloes.serie, k = estado.ano - s.de, soma = (r) => s.regimes[r].slice(0, k + 1).reduce((a, b) => a + b, 0);
        const ano = ['concessao', 'partilha', 'cessao'].reduce((a, r) => a + s.regimes[r][k], 0);
        return `<span><b>${fmt(soma('concessao') + soma('partilha') + soma('cessao'))}</b> ${LINGUA === 'pt' ? 'blocos até aqui' : 'blocks so far'}</span>` +
          `<span class="op"><b>${fmt(ano)}</b> ${LINGUA === 'pt' ? 'neste ano' : 'this year'}</span>` +
          `<span class="op"><i style="--c:var(--partilha)"></i>${fmt(soma('partilha'))} ${t('partilha')}</span>`;
      },
      ini: () => porId.leiloes.serie.de, fim: () => porId.leiloes.serie.ate, passo: 650, volta: false,
    },
    aves: {
      rot: () => (LINGUA === 'pt' ? 'Aves' : 'Birds'),
      n: () => 12, idx: () => (estado.mes || 1) - 1, poe: (i) => poeMes(i + 1),
      barras: () => [[css('--ink'), porId.aves.serie.meses]],
      aceso: (i, k) => !estado.mes || i === k,
      data: () => estado.mes ? mesNome(estado.mes) : (LINGUA === 'pt' ? 'o ano todo' : 'all year'),
      stats: () => {
        const s = porId.aves.serie;
        if (!estado.mes) return `<span><b>${fmt(s.meses.reduce((a, b) => a + b, 0))}</b> ${LINGUA === 'pt' ? 'registros' : 'records'}</span>`;
        const top = Object.entries(s.especies).sort((a, b) => b[1][estado.mes - 1] - a[1][estado.mes - 1])[0];
        return `<span><b>${fmt(s.meses[estado.mes - 1])}</b> ${LINGUA === 'pt' ? 'registros' : 'records'}</span>` +
          `<span class="op"><i style="--c:${ESPECIE[top[0]]}"></i>${top[0]}</span>`;
      },
      ini: () => mesNome(1, 'short'), fim: () => mesNome(12, 'short'), passo: 900, volta: true, tudo: true, vazio: () => !estado.mes, limpa: () => poeMes(0), rotTudo: () => (LINGUA === 'pt' ? 'ano todo' : 'all year'),
    },
    incidentes: {
      rot: () => (LINGUA === 'pt' ? 'Incidentes' : 'Incidents'),
      n: () => { const s = porId.incidentes.serie; return s.ate - s.de + 1; },
      idx: () => (estado.inc || porId.incidentes.serie.de) - porId.incidentes.serie.de,
      poe: (i) => poeInc(porId.incidentes.serie.de + i),
      barras: () => Object.entries(porId.incidentes.serie.cats).map(([c, v]) => [INC[c], v]),
      aceso: (i, k) => !estado.inc || i === k,
      data: () => { const s = porId.incidentes.serie; return estado.inc ? String(estado.inc) : `${s.de}–${s.ate}`; },
      stats: () => {
        const s = porId.incidentes.serie, v = (c) => estado.inc ? s.cats[c][estado.inc - s.de] : s.cats[c].reduce((a, b) => a + b, 0);
        return `<span><b>${fmt(Object.keys(s.cats).reduce((a, c) => a + v(c), 0))}</b> ${LINGUA === 'pt' ? 'incidentes' : 'incidents'}</span>` +
          ['vazamento', 'fogo'].map((c) => `<span class="op"><i style="--c:${INC[c]}"></i>${fmt(v(c))} ${t('inc_' + c)}</span>`).join('');
      },
      ini: () => porId.incidentes.serie.de, fim: () => porId.incidentes.serie.ate, passo: 900, volta: true, tudo: true,
      vazio: () => !estado.inc, limpa: () => poeInc(0), rotTudo: () => (LINGUA === 'pt' ? 'todos os anos' : 'all years'),
    },
  };
  function camada(id, on) {
    const i = ativas.indexOf(id);
    if (on && i < 0) ativas.push(id); else if (!on && i >= 0) ativas.splice(i, 1);
    if (on) modo = id; else if (modo === id) modo = ativas[ativas.length - 1] || null;
    para();
    el.hidden = !modo;
    abas.hidden = ativas.length < 2;
    abas.innerHTML = ativas.map((a) => `<button type="button" role="tab" data-m="${a}" aria-selected="${a === modo}">${MODOS[a].rot()}</button>`).join('');
    if (modo) { const M = MODOS[modo]; rng.max = M.n() - 1; document.getElementById('ln-ini').textContent = M.ini();
      document.getElementById('ln-fim').textContent = M.fim(); tudo.hidden = !M.tudo; if (M.tudo) tudo.textContent = M.rotTudo(); desenha(); }
  }
  function desenha() {
    if (!modo || el.hidden) return;
    const M = MODOS[modo], n = M.n(), k = M.idx(), dpr = Math.min(devicePixelRatio || 1, 2);
    const w = trilho.clientWidth, h = trilho.clientHeight;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const series = M.barras(), tot = Array.from({ length: n }, (_, i) => series.reduce((a, [, v]) => a + v[i], 0));
    const max = Math.max(...tot, 1), bw = w / n, gap = Math.min(3, bw * 0.25);
    for (let i = 0; i < n; i++) {
      let y = h; const aceso = M.aceso(i, k);
      for (const [cor, v] of series) {
        const bh = (v[i] / max) * (h - 2);
        g.globalAlpha = aceso ? 0.95 : 0.22; g.fillStyle = cor;
        g.fillRect(i * bw + gap / 2, y - bh, bw - gap, bh); y -= bh;
      }
    }
    g.globalAlpha = 1;
    cursor.style.left = ((k + 0.5) * bw) + 'px';
    cursor.style.opacity = M.vazio?.() ? 0 : 1;
    rng.value = k;
    document.getElementById('ln-data').textContent = M.data();
    document.getElementById('ln-stats').innerHTML = M.stats();
    tudo.setAttribute('aria-pressed', !!M.vazio?.());
  }
  const deX = (x) => { const r = trilho.getBoundingClientRect(), n = MODOS[modo].n(); return Math.max(0, Math.min(n - 1, Math.floor(((x - r.left) / r.width) * n))); };
  let arrasta = false;
  trilho.addEventListener('pointerdown', (e) => { arrasta = true; trilho.setPointerCapture(e.pointerId); para(); MODOS[modo].poe(deX(e.clientX)); });
  trilho.addEventListener('pointermove', (e) => { if (arrasta) { const i = deX(e.clientX); if (i !== MODOS[modo].idx() || MODOS[modo].vazio?.()) MODOS[modo].poe(i); } });
  trilho.addEventListener('pointerup', () => { arrasta = false; });
  trilho.addEventListener('wheel', (e) => { e.preventDefault(); para(); const M = MODOS[modo];
    M.poe(Math.max(0, Math.min(M.n() - 1, M.idx() + (e.deltaY > 0 || e.deltaX > 0 ? 1 : -1)))); }, { passive: false });
  rng.addEventListener('input', () => { para(); MODOS[modo].poe(+rng.value); });
  abas.addEventListener('click', (e) => { const m = e.target.closest('button')?.dataset.m; if (m) { modo = m; camada(m, true); } });
  tudo.addEventListener('click', () => { para(); MODOS[modo].limpa?.(); });
  function para() { if (toca) { clearInterval(toca); toca = 0; play.firstChild.textContent = '▶'; } }
  play.addEventListener('click', () => {
    if (toca) return para();
    const M = MODOS[modo];
    if (!M.volta && M.idx() >= M.n() - 1) M.poe(0);
    play.firstChild.textContent = '❚❚';
    toca = setInterval(() => { const i = M.idx() + 1;
      if (i >= M.n()) { if (M.volta) M.poe(0); else para(); } else M.poe(i); }, M.passo);
  });
  addEventListener('resize', () => requestAnimationFrame(desenha));
  return { camada, desenha, para };
})();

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
  if (k === 'cat') return t('inc_' + v);
  if (LINGUA === 'en' && (k === 'grav' || k === 'situacao')) return t('v_' + v) === 'v_' + v ? String(v) : t('v_' + v);
  if (k === 'campos') return String(v).replace(/\(\d\d\/\d\d\/\d{4}\)/g, '').split(/\s*,\s*/).filter(Boolean).slice(0, 12).join(', ');
  if (NUMERO.has(k) && typeof v === 'number') return fmt(v);
  return String(v);
}
// janela dos royalties, escrita a partir do catálogo: 'nov/2024 a out/2025' ou 'Nov 2024 to Oct 2025'
function janela(l = LINGUA, id = 'fluxo') {
  const f = (d) => { const m = new Date(d + 'T12:00:00').toLocaleString(l === 'pt' ? 'pt-BR' : 'en-US', { month: 'short' }).replace('.', '');
    return l === 'pt' ? `${m}/${d.slice(0, 4)}` : `${m} ${d.slice(0, 4)}`; };
  return porId[id]?.janela ? porId[id].janela.map(f).join(l === 'pt' ? ' a ' : ' to ') : '';
}
function abreFicha(f) {
  const id = f.source, c = porId[id], p = f.properties;
  const titulo = p.nome || p.projeto || p.rotulo || c[LINGUA] || c.pt;
  const chaves = FICHA[id] || Object.keys(p).filter((k) => !['nome', 'k', 'origem'].includes(k));
  let corpo = `<div class="kicker">${c[LINGUA] || c.pt}</div><h3>${esc(titulo)}</h3>`;
  if (id === 'fluxo' && p.k === 'origem') {
    corpo = `<div class="kicker">${c[LINGUA] || c.pt}</div><h3>${p.uf} · ${p.amb}</h3><p class="mais">${t('fluxo_nota')}</p>`;
  } else {
    if (id === 'fluxo') corpo = `<div class="kicker">${c[LINGUA] || c.pt} · ${janela()}</div><h3>${esc(p.nome)} · ${p.uf}</h3>` +
      `<div class="barra" style="width:${Math.max(2, 100 * Math.sqrt(p.total / porId.fluxo.total) * 3)}%"></div>`;
    corpo += '<dl>' + chaves.map((k) => [k, valor(k, p[k])]).filter(([, v]) => v != null)
      .map(([k, v]) => `<dt>${t('f_' + k)}</dt><dd>${esc(v)}</dd>`).join('') + '</dl>';
    if (id === 'aves') corpo += `<p class="mais">${LINGUA === 'pt' ? 'Registro do GBIF: avistamento no mar, ave encontrada na praia ou exemplar de coleção. Mostra onde e quando alguém procurou, não quantas aves havia.' : 'GBIF record: sighting at sea, bird found on a beach, or museum specimen. It shows where and when someone looked, not how many birds there were.'}</p>`;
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
  seg: '<path d="M12 3l9 17H3zM12 10v4M12 17v.5"/>',
  energia: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  bio: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14zM5 19l7-7"/>',
  aves: '<path d="M3 13c3-1 5-4 6-7 1 3 2 5 3 5s2-2 3-5c1 3 3 6 6 7M10 14l2 4 2-4"/>',
  abast: '<path d="M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16M4 21h11M7.5 7h4M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
  base: '<path d="M3 15c3-3 5 3 9 0s6 3 9 0M3 10c3-3 5 3 9 0s6 3 9 0"/>',
};
// legendas: só onde a cor diz alguma coisa
const LEG = () => ({
  pocos: [[C.campos, LINGUA === 'pt' ? 'produzindo' : 'producing'], ['#4fd1c5', LINGUA === 'pt' ? 'injetando' : 'injecting'],
    [C.pocos, LINGUA === 'pt' ? 'outros · tamanho = petróleo produzido' : 'other · size = oil produced']],
  postos: [['#1fa34a', 'Vibra'], ['#f5c400', 'Ipiranga'], ['#e2231a', 'Raízen'], [C.postos, LINGUA === 'pt' ? 'bandeira branca' : 'unbranded'], ['#4a90e2', LINGUA === 'pt' ? 'outras' : 'other']],
  dutos: [[css('--gas'), LINGUA === 'pt' ? 'gás' : 'gas', 'l'], [ESCURO ? '#c9a227' : '#7a5a00', LINGUA === 'pt' ? 'petróleo e derivados' : 'oil and products', 'l']],
  campos: [[`linear-gradient(90deg, ${ESCURO ? '#5a3a10' : '#f1c27d'}, #d98a00, ${ESCURO ? '#fff1b8' : '#7a3500'})`, LINGUA === 'pt' ? `petróleo por dia, ${janela('pt', 'campos')}` : `oil per day, ${janela('en', 'campos')}`, 'g']],
  fluxo: [[`repeating-linear-gradient(90deg, ${C.fluxo} 0 6px, transparent 6px 9px)`, LINGUA === 'pt' ? 'largura = R$ recebido · 30 maiores' : 'width = R$ received · top 30', 'g']],
  aves: Object.entries(ESPECIE).map(([n, c]) => [c, n]),
  incidentes: ['vazamento', 'fogo', 'pessoas', 'poco', 'queda', 'parada', 'outro'].map((c) => [INC[c], t('inc_' + c)])
    .concat([['transparent', LINGUA === 'pt' ? 'tamanho = gravidade · contorno = houve morte' : 'size = severity · outline = deaths']]),
  termeletricas: [[COMB().gas, LINGUA === 'pt' ? 'gás' : 'gas'], [COMB().oleo, LINGUA === 'pt' ? 'óleo' : 'oil'], [COMB().carvao, LINGUA === 'pt' ? 'carvão' : 'coal'],
    [COMB().outro, LINGUA === 'pt' ? 'outros · tamanho = potência · vazada = prevista' : 'other · size = capacity · hollow = planned']],
  plataformas: [[C.plataformas, LINGUA === 'pt' ? 'tamanho = capacidade de petróleo' : 'size = oil capacity']],
});
function legenda(id) {
  const l = LEG()[id];
  if (!l) return '';
  return `<div class="leg">${l.map(([c, txt, k]) => `<span><i class="${k || ''}" style="--c:${c}"></i>${txt}</span>`).join('')}</div>`;
}

// a cor é clara? (para o ✓ da caixinha sair escuro sobre amarelo e branco, claro sobre azul e marrom)
function claro(cor) {
  const cv = claro.cv || (claro.cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }));
  cv.fillStyle = '#000'; cv.fillStyle = cor; cv.fillRect(0, 0, 1, 1);
  const [r, g, b] = cv.getImageData(0, 0, 1, 1).data;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}

function painel() {
  const nav = document.getElementById('camadas');
  const FIM = ['leiloes', 'base'];
  const grupos = CAT.grupos.filter((g) => CAT.camadas.some((c) => c.grupo === g.id))
    .sort((a, b) => FIM.indexOf(a.id) - FIM.indexOf(b.id));
  nav.innerHTML = grupos.map((g) => `<details class="grupo"><summary><h2><svg viewBox="0 0 24 24" aria-hidden="true">${ICONE[g.id] || ''}</svg>${g[LINGUA] || g.pt}</h2></summary>` +
    CAT.camadas.filter((c) => c.grupo === g.id && !FIXAS.has(c.id)).map((c) => {
      const forma = c.tipo === 'ponto' ? 'ponto' : (c.tipo === 'linha' || c.tipo === 'fluxo') ? 'linha' : '';
      const cor = C[c.id] || css('--accent');
      return `<button class="cam" data-id="${c.id}"${c.zmin > 0 ? ` data-zmin="${c.zmin}"` : ''} aria-pressed="false" style="--c:${cor};--marca:${claro(cor) ? '#111' : '#fff'}">` +
        `<i class="sw ${forma}"></i><span class="nome">${c[LINGUA] || c.pt}` +
        (c.zmin > 0 ? `<small class="perto">${LINGUA === 'pt' ? 'aproxime para ver' : 'zoom in to see'}</small>` : '') +
        `</span><span class="n">${fmt(c.n)}</span></button>` + legenda(c.id);
    }).join('') + '</details>').join('');
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('.cam');
    if (b) liga(b.dataset.id, !estado.ligadas.has(b.dataset.id));
  });
}

// camadas cujos tiles só começam num zoom maior: avisa "aproxime para ver" enquanto o mapa estiver longe
function longe() {
  const z = mapa.getZoom();
  for (const b of document.querySelectorAll('.cam[data-zmin]')) b.classList.toggle('longe', z < +b.dataset.zmin);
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
    paint: { 'circle-radius': ['+', ['get', 'r'], 9], 'circle-color': ['get', 'c'], 'circle-opacity': 0.22, 'circle-blur': 0.5 } });
  mapa.addLayer({ id: 'realce-anel', type: 'circle', source: 'realce', filter: pt, paint: {
    'circle-radius': ['case', ['==', ['get', 'm'], 'sel'], ['+', ['get', 'r'], 2], ['get', 'r']], 'circle-color': 'transparent',
    'circle-stroke-color': ['case', ['==', ['get', 'm'], 'sel'], ['get', 'c'], css('--ink')],
    'circle-stroke-width': ['case', ['==', ['get', 'm'], 'sel'], 2.5, 1.5], 'circle-stroke-opacity': 0.95 } });
  mapa.addLayer({ id: 'realce-linha', type: 'line', source: 'realce', filter: ['!', pt], layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': ['case', ['==', ['get', 'm'], 'sel'], ['get', 'c'], css('--ink')], 'line-width': ['case', ['==', ['get', 'm'], 'sel'], 3, 1.8], 'line-opacity': 0.9 } });
}
// raio do anel = raio do que está desenhado + folga, no zoom atual (mesmas contas das camadas)
function raio(f) {
  const z = mapa.getZoom(), p = f.properties, lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
  const zt = (z0, z1) => (z - z0) / (z1 - z0);
  let r = 6;
  if (f.source === 'plataformas') {
    const t = Math.sqrt(p.bbl_dia || 0) / 450, s = lerp(lerp(0.28, 0.5, t), lerp(0.6, 1.1, t), zt(3, 10));
    r = s * 16;
  } else if (f.source === 'refinarias') {
    const t = Math.sqrt(p.bpd || 0) / 650; r = lerp(lerp(3, 9, t), lerp(6, 20, t), zt(3, 10));
  } else if (f.source === 'pocos') {
    const t = Math.sqrt(p.bbl || 0) / 15000; r = z < 8 ? lerp(1, 3, t) : lerp(lerp(1.6, 9, t), lerp(3, 18, t), zt(8, 12));
  } else if (f.source === 'fluxo') {
    r = lerp(1, 14, Math.sqrt(p.total || 0) / 47000);
  } else r = lerp(2.5, 7, zt(3, 10));
  return Math.round(Math.max(r, 3) + 4);
}
function marca(tipo, f) {
  MARCAS[tipo] = f ? { type: 'Feature', geometry: f.geometry, properties: { m: tipo, r: raio(f), c: f.source === 'fluxo' ? C.fluxo : css('--accent') } } : null;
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

// sem WebGL, ou com o contexto perdido (memória do aparelho), o mapa vira um aviso em vez de uma tela vazia
const temGL = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };
function avisoGL(perdido) {
  if (document.getElementById('semgl')) return;
  const el = Object.assign(document.createElement('div'), { id: 'semgl', className: 'vidro' });
  el.setAttribute('role', 'alert');
  el.append(Object.assign(document.createElement('p'), { textContent: t(perdido ? 'gl_perdido' : 'sem_gl') }));
  if (perdido) el.append(Object.assign(document.createElement('button'), { type: 'button', textContent: t('recarregar'), onclick: () => location.reload() }));
  document.body.append(el);
}

async function inicia() {
  textos(); gaveta(); canto();
  CAT = window.__CAT || await (await fetch('dados/camadas.json')).json();
  for (const c of CAT.camadas) porId[c.id] = c;
  painel();
  for (const el of document.querySelectorAll('[data-janela]')) el.textContent = janela(LINGUA, el.dataset.janela || 'fluxo');
  for (const el of document.querySelectorAll('[data-n]')) el.textContent = fmt(porId[el.dataset.n]?.n);
  const n = (id) => porId[id] ? fmt(porId[id].n) : '—';
  document.getElementById('kpis').innerHTML = [[n('pocos'), LINGUA === 'pt' ? 'poços' : 'wells'], [n('plataformas'), LINGUA === 'pt' ? 'plataformas' : 'platforms'],
    [porId.fluxo ? 'R$ ' + fmt(porId.fluxo.total / 1e9, 1) + (LINGUA === 'pt' ? ' bi' : ' bn') : '—', LINGUA === 'pt' ? 'royalties e PE, 12 meses' : 'royalties + SP, 12 months']]
    .map(([v, r]) => `<div><b>${v}</b><span>${r}</span></div>`).join('');
  if (!temGL()) return avisoGL(false);
  mapa = new maplibregl.Map({
    container: 'mapa', bounds: BR, fitBoundsOptions: { padding: CELULAR ? { top: 20, bottom: 110, left: 10, right: 10 } : { top: 30, bottom: 30, left: 340, right: 30 } },
    style: { version: 8, glyphs: 'https://protomaps.github.io/basemaps-assets/fonts/{fontstack}/{range}.pbf', sources: {}, layers: [{ id: 'fundo', type: 'background', paint: { 'background-color': css('--mar-fundo') } }] },
    hash: 'v', attributionControl: { compact: true, customAttribution: 'ANP · EPE · IBGE · GBIF.org' }, maxZoom: 15, minZoom: 2, maxPitch: 80, pitch: 40,
    pixelRatio: Math.min(devicePixelRatio || 1, 2), fadeDuration: 0,
    cancelPendingTileRequestsWhileZooming: true,
  });
  window.mapa = mapa;
  mapa.on('webglcontextlost', () => avisoGL(true));
  mapa.on('load', () => {
    realce();
    mapa.addImage('plataforma', iconePlataforma(), { pixelRatio: 2 });
    for (const c of CAT.camadas) if (c.ligada || FIXAS.has(c.id)) liga(c.id, true);
    modo3D(true, { semVoo: true });
    longe(); mapa.on('zoomend', longe);
    const tour = new URLSearchParams(location.search).get('tour');
    document.dispatchEvent(new CustomEvent('mapa-pronto', { detail: { tour } }));
  });
  const interativas = () => mapa.getStyle().layers.map((l) => l.id).filter((id) => !/^(fundo|batimetria|uf-|municipios|bacias-fill|setores|sismica2d|presal-fill|realce|plataformas-halo)/.test(id) && mapa.getLayoutProperty(id, 'visibility') !== 'none');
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
  mapa.on('moveend', () => { if (estado.tres) postos3D(); });
  document.getElementById('btn-casa').addEventListener('click', () => mapa.fitBounds(BR, { pitch: 40, bearing: 0,  padding: CELULAR ? { top: 20, bottom: 110, left: 10, right: 10 } : { top: 30, bottom: 30, left: 340, right: 30 } }));
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || document.body.classList.contains('em-tour')) return;
    document.getElementById('ficha').hidden = true; marca('sel', null);
    document.getElementById('notas').classList.remove('aberto'); document.getElementById('btNotas').setAttribute('aria-expanded', false);
  });
}
// modelinhos 3D das camadas de pontos em terra; postos só a partir do zoom 12, com o que está à vista
const TERRA3D = ['refinarias', 'terminais_liq', 'terminais_gnl', 'upgn', 'ppgn', 'petroquimicas', 'formuladores', 'solventes', 'etanol', 'biodiesel', 'biometano', 'postos'];
const cacheGeo = {};
// no 3D, o círculo 2D some quando o modelinho já se lê (zoom 11 a 13); fora do 3D volta inteiro
function some2D(id, on) {
  const l = id + '-pt';
  if (!mapa.getLayer(l)) return;
  mapa.setPaintProperty(l, 'circle-opacity', on ? ['interpolate', ['linear'], ['zoom'], 11, id === 'postos' ? 0.75 : 1, 13, 0] : id === 'postos' ? 0.75 : 1);
  mapa.setPaintProperty(l, 'circle-stroke-opacity', on ? ['interpolate', ['linear'], ['zoom'], 11, 1, 13, 0] : 1);
}
async function terra3D(id, on) {
  if (!TERRA3D.includes(id)) return;
  some2D(id, on);
  if (!on) return tres.mostra(id, false);
  if (id === 'postos') return postos3D();
  cacheGeo[id] ||= await (await fetch(url(porId[id].arquivo))).json();
  tres.poeTerra(id, cacheGeo[id].features);
}
function postos3D() {
  if (!tres || !estado.tres || !estado.ligadas.has('postos')) return;
  if (mapa.getZoom() < 12) return tres.poeTerra('postos', []);
  const vistos = new Map();
  for (const f of mapa.querySourceFeatures('postos', { sourceLayer: 'postos' })) vistos.set(f.id ?? f.geometry.coordinates.join(), f);
  tres.poeTerra('postos', [...vistos.values()].slice(0, 3000));
}

// ── 3D: inclina, libera a rotação e carrega o three.js só agora ──
const URL3 = new URL('pipeline/vendor/three-0.170.0.module.min.js', location.href).href;
const URL_TRES = new URL('tres.js', location.href).href;
let tres = null, carga3D = null;
async function modo3D(on, { semVoo = false } = {}) {
  estado.tres = on;   // já no começo: o tour pode ler o estado enquanto o three.js carrega
  if (on) {
    if (!estado.ligadas.has('plataformas')) liga('plataformas');
    if (!tres) {
      carga3D ||= (async () => {
        const { criaCamada3D } = await import(URL_TRES);
        const geo = await (await fetch(url(porId.plataformas.arquivo))).json();
        return criaCamada3D({ maplibregl, mapa, plataformas: geo, url3: URL3,
          cores: { chama: '#ff5a14', riser: ESCURO ? '#7fb3d9' : '#33536b', agua: ESCURO ? '#0d3050' : '#5f93b5', brilho: '#ffffff' } });
      })();
      try { tres = await carga3D; } catch (e) { console.warn('3D', e); carga3D = null; estado.tres = false; return; }
      if (!estado.tres) return;   // desligaram enquanto carregava
    }
    if (!mapa.getLayer('plataformas-3d')) mapa.addLayer(tres.camada);
    topo();
    for (const id of TERRA3D) if (estado.ligadas.has(id)) terra3D(id, true);
    // de longe o modelo teria poucos pixels (o teto evita colisão): o ícone segue por cima e some entre z10 e z12
    if (mapa.getLayer('plataformas-pt')) mapa.setPaintProperty('plataformas-pt', 'icon-opacity', ['interpolate', ['linear'], ['zoom'], 10, 1, 12, 0]);
    mapa.on('zoomend', () => { if (estado.tres) mapa.triggerRepaint(); });
    if (mapa.getLayer('plataformas-halo')) mapa.setLayoutProperty('plataformas-halo', 'visibility', 'none');
    // no 3D o mar aparece: preenchimentos ficam leves
    for (const [l, op] of [['campos-fill', 0.22], ['blocos-fill', 0.08], ['leiloes-fill', 0.12]]) if (mapa.getLayer(l)) mapa.setPaintProperty(l, 'fill-opacity', op);
    if (!semVoo && mapa.getPitch() < 30) mapa.easeTo({ pitch: 62, bearing: mapa.getBearing() || -20, zoom: Math.max(mapa.getZoom(), 8.5), duration: 1400 });
  } else {
    if (mapa.getLayer('plataformas-3d')) mapa.removeLayer('plataformas-3d');
    if (mapa.getLayer('plataformas-pt')) mapa.setPaintProperty('plataformas-pt', 'icon-opacity', 1);
    for (const id of TERRA3D) some2D(id, false);
    if (estado.ligadas.has('plataformas') && mapa.getLayer('plataformas-halo')) mapa.setLayoutProperty('plataformas-halo', 'visibility', 'visible');
    for (const [l, op] of [['campos-fill', 0.75], ['blocos-fill', 0.22], ['leiloes-fill', 0.35]]) if (mapa.getLayer(l)) mapa.setPaintProperty(l, 'fill-opacity', op);
    if (!semVoo) mapa.easeTo({ pitch: 0, bearing: 0, duration: 900 });
  }
}

window.petroleo = { liga, poeAno, poeMes, poeInc, modo3D, cat: () => CAT, porId: () => porId, C, abreFicha, janela };
inicia();
