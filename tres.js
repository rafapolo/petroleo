/* Plataformas em 3D sobre o mar: camada customizada do MapLibre que divide o contexto WebGL com o three.js.
   Só carrega quando o visitante liga o 3D (import dinâmico). Cada tipo de unidade tem um modelo:
   FIXA = jaqueta, FPSO/FSO/navio = casco, SEMI/TLWP/FPU = pontões e colunas, BOIA = boia.
   Dados no desenho: os risers descem pela lâmina d'água real (escala vertical comprimida),
   a chama do flare cresce com a capacidade de processar petróleo, o casco do FPSO gira com o vento.
   Uma InstancedMesh por tipo: poucas chamadas de desenho para as 183 unidades. */
const ORIGEM = [-41.2, -23.6];          // centro das bacias de Campos e Santos: o mundo local, em metros
const VZ_RISER = 0.09;                  // 2.500 m de lâmina viram ~225 m de riser desenhado
const ALVO_PX = 64;                     // tamanho mínimo de uma plataforma na tela, em pixels

export async function criaCamada3D({ maplibregl, mapa, plataformas, cores, url3 }) {
  const THREE = await import(url3);
  const o = maplibregl.MercatorCoordinate.fromLngLat(ORIGEM, 0);
  const m = o.meterInMercatorCoordinateUnits();
  const local = (lng, lat) => { const c = maplibregl.MercatorCoordinate.fromLngLat([lng, lat], 0); return [(c.x - o.x) / m, (o.y - c.y) / m]; };

  // ── geometria: peças simples juntadas numa geometria por modelo, com cor por vértice ──
  const COR = { aco: new THREE.Color('#d9dde2'), modulo: new THREE.Color('#e8e2d0'), casco: new THREE.Color('#5d6670'),
    convés: new THREE.Color('#8a8f96'), laranja: new THREE.Color('#ff7a1a'), heli: new THREE.Color('#2fbf71'), boia: new THREE.Color('#ffcf33') };
  function peca(geo, cor, x = 0, y = 0, z = 0, rx = 0, rz = 0) {
    const g = geo.toNonIndexed();
    g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z);
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) cor.toArray(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.deleteAttribute('uv');
    return g;
  }
  function junta(pecas) {
    let n = 0; for (const p of pecas) n += p.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cor = new Float32Array(n * 3);
    let k = 0;
    for (const p of pecas) { pos.set(p.attributes.position.array, k); nor.set(p.attributes.normal.array, k); cor.set(p.attributes.color.array, k); k += p.attributes.position.array.length; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(cor, 3));
    return g;
  }
  const caixa = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const cil = (r0, r1, h, s = 8) => new THREE.CylinderGeometry(r0, r1, h, s);   // eixo Y: girar para Z
  const em = Math.PI / 2;
  // unidades em metros; z para cima, a água em z = 0
  const jaqueta = () => {
    const p = [];
    for (const [x, y] of [[-22, -22], [22, -22], [-22, 22], [22, 22]]) p.push(peca(cil(1.8, 2.6, 30), COR.aco, x, y, 5, em));
    p.push(peca(caixa(62, 62, 6), COR.convés, 0, 0, 23));
    p.push(peca(caixa(40, 26, 14), COR.modulo, -6, -10, 33));
    p.push(peca(caixa(22, 20, 10), COR.laranja, 14, 14, 31));
    p.push(peca(cil(9, 9, 1.2, 16), COR.heli, -18, 20, 41, em));
    p.push(peca(cil(1.2, 4.5, 34), COR.aco, 18, -18, 43, em));                     // torre de perfuração
    p.push(peca(cil(0.9, 0.9, 46), COR.aco, 34, 8, 40, 0, -0.9));                   // lança do flare
    return junta(p);
  };
  const casco = (curto = false) => {
    const L = curto ? 240 : 320, p = [];
    p.push(peca(caixa(L, 58, 22), COR.casco, 0, 0, 2));
    p.push(peca(cil(29, 29, 22, 3), COR.casco, L / 2 + 14, 0, 2, em));              // proa
    p.push(peca(caixa(L, 58, 2), COR.convés, 0, 0, 14));
    if (!curto) for (let i = 0; i < 6; i++) p.push(peca(caixa(34, 44, 12 + (i % 3) * 4), i % 2 ? COR.modulo : COR.laranja, -L / 2 + 50 + i * 42, 0, 21 + (i % 3) * 2));
    p.push(peca(caixa(28, 50, 30), COR.modulo, -L / 2 + 18, 0, 30));                // casario
    p.push(peca(cil(10, 10, 1.2, 16), COR.heli, -L / 2 + 18, 0, 46, em));
    p.push(peca(cil(7, 7, 30, 12), COR.aco, L / 2 - 30, 0, 18, em));                // torre do turret
    p.push(peca(cil(1.1, 1.6, 60), COR.aco, L / 2 - 6, 0, 48, em));                 // torre do flare
    return junta(p);
  };
  const semi = () => {
    const p = [];
    for (const y of [-34, 34]) p.push(peca(caixa(110, 16, 10), COR.casco, 0, y, -8));
    for (const [x, y] of [[-40, -34], [40, -34], [-40, 34], [40, 34]]) p.push(peca(cil(7, 7, 34, 12), COR.laranja, x, y, 6, em));
    p.push(peca(caixa(100, 86, 8), COR.convés, 0, 0, 26));
    p.push(peca(caixa(60, 40, 14), COR.modulo, -10, 0, 37));
    p.push(peca(cil(1.4, 5, 40), COR.aco, 28, 0, 50, em));
    p.push(peca(cil(10, 10, 1.2, 16), COR.heli, -40, 28, 31, em));
    return junta(p);
  };
  const boia = () => junta([peca(cil(6, 7, 5, 16), COR.boia, 0, 0, 1.5, em), peca(cil(4, 4, 2, 16), COR.laranja, 0, 0, 5, em),
    peca(cil(0.8, 0.8, 8), COR.aco, 0, 0, 9, em)]);
  // satélite: tripé raso do Nordeste, convés pequeno, sem torre
  const satelite = () => {
    const p = [];
    for (const [x, y] of [[-8, -6], [8, -6], [0, 9]]) p.push(peca(cil(0.9, 1.4, 20), COR.aco, x, y, 4, em));
    p.push(peca(caixa(24, 22, 3), COR.convés, 0, 0, 14));
    p.push(peca(caixa(10, 8, 6), COR.modulo, -4, 0, 19));
    p.push(peca(cil(0.4, 0.4, 14), COR.aco, 9, 6, 22, em));
    return junta(p);
  };
  // base de gravidade em concreto: caixão redondo na linha d'água, coluna e convés
  const concreto = () => {
    const CZ = new THREE.Color('#b9b5aa'), p = [];
    p.push(peca(cil(22, 24, 10, 20), CZ, 0, 0, 1, em));
    p.push(peca(cil(7, 9, 18, 16), CZ, 0, 0, 15, em));
    p.push(peca(caixa(40, 36, 5), COR.convés, 0, 0, 26));
    p.push(peca(caixa(20, 16, 10), COR.modulo, -6, 0, 33));
    p.push(peca(cil(0.6, 0.6, 22), COR.aco, 14, 10, 34, 0, -0.7));
    return junta(p);
  };
  // FPSO circular (conceito Sevan, Piranema): casco cilíndrico, planta por cima
  const circular = () => {
    const p = [];
    p.push(peca(cil(42, 46, 26, 28), COR.casco, 0, 0, 2, em));
    p.push(peca(cil(42, 42, 2, 28), COR.convés, 0, 0, 16, em));
    for (let i = 0; i < 5; i++) { const a = i * 1.257; p.push(peca(caixa(18, 18, 10 + (i % 2) * 5), i % 2 ? COR.modulo : COR.laranja, Math.cos(a) * 20, Math.sin(a) * 20, 23)); }
    p.push(peca(caixa(16, 22, 18), COR.modulo, -30, 0, 26));
    p.push(peca(cil(1.1, 1.5, 50), COR.aco, 32, 0, 42, em));
    return junta(p);
  };
  // FSO: casco de armazenamento, casario na popa, sem planta de processo
  const fso = () => {
    const L = 260, p = [];
    p.push(peca(caixa(L, 50, 22), COR.casco, 0, 0, 2));
    p.push(peca(cil(25, 25, 22, 3), COR.casco, L / 2 + 12, 0, 2, em));
    p.push(peca(caixa(L, 50, 2), COR.convés, 0, 0, 14));
    p.push(peca(caixa(26, 44, 24), COR.modulo, -L / 2 + 16, 0, 27));
    p.push(peca(cil(6, 6, 16, 12), COR.aco, L / 2 - 24, 0, 22, em));        // turret
    for (let i = 0; i < 5; i++) p.push(peca(cil(0.8, 0.8, 40), COR.laranja, -60 + i * 30, 0, 16, 0, em));   // tubulação no convés
    return junta(p);
  };
  // navio-tanque: casco liso, casario na popa
  const tanque = () => {
    const L = 230, p = [];
    p.push(peca(caixa(L, 40, 18), new THREE.Color('#7a2f2a'), 0, 0, 0));
    p.push(peca(cil(20, 20, 18, 3), new THREE.Color('#7a2f2a'), L / 2 + 10, 0, 0, em));
    p.push(peca(caixa(L, 40, 2), COR.convés, 0, 0, 10));
    p.push(peca(caixa(20, 34, 22), COR.modulo, -L / 2 + 14, 0, 22));
    p.push(peca(cil(2.5, 2.5, 10, 10), COR.laranja, -L / 2 + 8, 0, 37, em));
    return junta(p);
  };
  // navio-sonda: torre de perfuração alta no meio, heliponto e casario na proa
  const sonda = () => {
    const L = 228, p = [];
    p.push(peca(caixa(L, 42, 18), COR.casco, 0, 0, 0));
    p.push(peca(cil(21, 21, 18, 3), COR.casco, L / 2 + 10, 0, 0, em));
    p.push(peca(caixa(L, 42, 2), COR.convés, 0, 0, 10));
    p.push(peca(caixa(26, 40, 20), COR.modulo, L / 2 - 20, 0, 21));
    p.push(peca(cil(11, 11, 1.2, 16), COR.heli, L / 2 - 20, 0, 32, em));
    p.push(peca(caixa(30, 30, 6), COR.laranja, 0, 0, 14));
    p.push(peca(cil(3, 12, 62), COR.aco, 0, 0, 46, em));                    // torre
    p.push(peca(caixa(60, 30, 10), COR.modulo, -60, 0, 16));
    return junta(p);
  };
  // TLWP (P-61): anel de pontões, quatro colunas, convés compacto; os tendões vão ao fundo
  const tlwp = () => {
    const p = [];
    for (const [x, y, w, h] of [[0, -30, 76, 12], [0, 30, 76, 12], [-30, 0, 12, 76], [30, 0, 12, 76]]) p.push(peca(caixa(w, h, 9), COR.casco, x, y, -7));
    for (const [x, y] of [[-30, -30], [30, -30], [-30, 30], [30, 30]]) p.push(peca(cil(8, 8, 32, 14), COR.boia, x, y, 6, em));
    p.push(peca(caixa(80, 80, 7), COR.convés, 0, 0, 25));
    p.push(peca(caixa(44, 34, 14), COR.modulo, -8, -8, 35));
    p.push(peca(cil(1.4, 4.5, 36), COR.aco, 22, 22, 46, em));
    return junta(p);
  };

  const MODELO = (p) => {
    const t = String(p.tipo || '').toUpperCase(), nome = String(p.nome || '').toUpperCase();
    if (nome.includes('PIRANEMA') || nome.includes('SEVAN')) return 'circular';
    if (t === 'FIXA (CONCRETO)') return 'concreto';
    if (t.startsWith('FIXA')) return (+p.lamina || 0) < 40 && (+p.bbl_dia || 0) < 5000 ? 'satelite' : 'jaqueta';
    if (t === 'FPSO' || t === 'FPU') return 'fpso';     // a P-53 (FPU) é um petroleiro convertido, com turret
    if (t === 'FSO') return 'fso';
    if (t.includes('SONDA')) return 'sonda';
    if (t.includes('TANQUE')) return 'tanque';
    if (t === 'TLWP') return 'tlwp';
    if (t.includes('SEMI')) return 'semi';
    return 'boia';
  };
  const GEO = { jaqueta: jaqueta(), satelite: satelite(), concreto: concreto(), fpso: casco(), circular: circular(), fso: fso(),
    tanque: tanque(), sonda: sonda(), semi: semi(), tlwp: tlwp(), boia: boia() };
  // meia-extensão de cada modelo (m): para o teto de ampliação não deixar uma unidade encostar na vizinha
  const RAIO = { jaqueta: 36, satelite: 13, concreto: 25, fpso: 180, circular: 47, fso: 145, tanque: 125, sonda: 125, semi: 58, tlwp: 45, boia: 8 };
  // ponto do flare (sem flare: chama zero)
  const FLARE = { jaqueta: [52, 4, 58], satelite: [9, 6, 30], concreto: [26, 18, 46], fpso: [154, 0, 80], circular: [32, 0, 68],
    fso: null, tanque: null, sonda: null, semi: [28, 0, 72], tlwp: [22, 22, 66], boia: null };

  const itens = plataformas.features.map((f, i) => {
    const p = f.properties, [x, y] = local(...f.geometry.coordinates), mod = MODELO(p);
    // casco gira com o vento e a corrente: rumo fixo por unidade, a partir do nome (sem aleatório)
    let h = 0; for (const ch of String(p.nome || i)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return { x, y, mod, rumo: ['fpso', 'fso', 'tanque', 'sonda'].includes(mod) ? 0.6 + ((h % 1000) / 1000 - 0.5) * 0.7 : (h % 4) * em,
      lamina: Math.max(0, +p.lamina || 0), bbl: Math.max(0, +p.bbl_dia || 0), nome: p.nome };
  });
  // teto de ampliação por unidade: 42% da distância até a vizinha mais próxima, sobre o seu raio
  for (const a of itens) {
    let d = Infinity;
    for (const b of itens) if (a !== b) d = Math.min(d, Math.hypot(a.x - b.x, a.y - b.y));
    a.teto = Math.max(1, (0.42 * d) / RAIO[a.mod]);
  }

  const cena = new THREE.Scene();
  cena.add(new THREE.HemisphereLight(0xeaf1ff, 0x1a2a38, 2.4)); cena.add(new THREE.AmbientLight(0xffffff, 0.9));
  const sol = new THREE.DirectionalLight(0xfff1dd, 3.2); sol.position.set(-0.6, -0.8, 1.2); cena.add(sol);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2a2a });
  const malhas = {};
  for (const mod of Object.keys(GEO)) {
    const lista = itens.filter((it) => it.mod === mod);
    if (!lista.length) continue;
    const im = new THREE.InstancedMesh(GEO[mod], mat, lista.length);
    im.frustumCulled = false; im.userData.lista = lista;
    cena.add(im); malhas[mod] = im;
  }
  // chamas: cone emissivo, tremendo no tempo; tamanho pela capacidade
  const chamaGeo = new THREE.ConeGeometry(1, 1, 10).translate(0, 0.5, 0).rotateX(em);
  const chamaMat = new THREE.MeshBasicMaterial({ color: cores.chama, transparent: true, opacity: 0.95, depthWrite: false });
  const chamas = new THREE.InstancedMesh(chamaGeo, chamaMat, itens.length);
  chamas.frustumCulled = false; cena.add(chamas);
  // risers: linhas do convés ao fundo, com a lâmina d'água real comprimida
  const rp = [];
  for (const it of itens) for (let k = 0; k < 4; k++) {
    if (it.mod === 'tlwp') { const cx = k % 2 ? 30 : -30, cy = k < 2 ? -30 : 30; rp.push(it.x + cx, it.y + cy, -10, it.x + cx, it.y + cy, -it.lamina * VZ_RISER); continue; }
    const dx = (k - 1.5) * 6;
    rp.push(it.x + dx, it.y, 0, it.x + dx * 3, it.y + (k % 2 ? 14 : -14), -it.lamina * VZ_RISER);
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  const risers = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: cores.riser, transparent: true, opacity: 0.55 }));
  risers.frustumCulled = false; cena.add(risers);
  // água: plano grande com ondulação e brilho do sol, translúcido, por cima dos risers
  const NP = 64, pts = Array.from({ length: NP }, () => new THREE.Vector2(1e9, 1e9));
  const aguaMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, cor: { value: new THREE.Color(cores.agua) }, brilho: { value: new THREE.Color(cores.brilho) },
      pts: { value: pts }, raio: { value: 9000 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform vec3 cor; uniform vec3 brilho; uniform vec2 pts[${NP}]; uniform float raio; varying vec2 vP;
      float h(vec2 p){ return sin(p.x*0.011+t*1.3)*0.5 + sin(p.y*0.017-t*1.1)*0.35 + sin((p.x+p.y)*0.007+t*0.7)*0.6 + sin((p.x-p.y)*0.023+t*1.9)*0.2; }
      void main(){ vec2 e = vec2(6.0,0.0); vec3 n = normalize(vec3(h(vP-e.xy)-h(vP+e.xy), h(vP-e.yx)-h(vP+e.yx), 0.9));
        float s = pow(max(dot(n, normalize(vec3(-0.35,-0.5,0.8))),0.0), 60.0);
        float d = 1e9; for (int i = 0; i < ${NP}; i++) d = min(d, distance(vP, pts[i]));
        float a = 1.0 - smoothstep(raio * 0.35, raio, d); if (a < 0.01) discard;
        gl_FragColor = vec4(cor + brilho*s, (0.22 + s*0.55) * a); }`,
  });
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), aguaMat);
  agua.position.z = 0.5; agua.renderOrder = 2; agua.frustumCulled = false; cena.add(agua);
  function aguaPerto(cx, cy, esc) {
    const perto = itens.map((it) => [it, (it.x - cx) ** 2 + (it.y - cy) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, NP);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    perto.forEach(([it], i) => { pts[i].set(it.x, it.y); x0 = Math.min(x0, it.x); y0 = Math.min(y0, it.y); x1 = Math.max(x1, it.x); y1 = Math.max(y1, it.y); });
    const r = aguaMat.uniforms.raio.value = Math.max(2500, 1800 * Math.min(esc, 6));
    agua.scale.set(x1 - x0 + 2 * r, y1 - y0 + 2 * r, 1); agua.position.x = (x0 + x1) / 2; agua.position.y = (y0 + y1) / 2;
  }

  // ── instalações em terra (e postos): um modelinho por camada ──
  const T = { tanque: new THREE.Color('#e9e6dc'), torre: new THREE.Color('#c3c8ce'), verde: new THREE.Color('#57b85a'),
    cana: new THREE.Color('#c9d64a'), teto: new THREE.Color('#e23b2e'), azul: new THREE.Color('#2f7fd1') };
  const tanques = (lista, cor = T.tanque) => lista.map(([x, y, r, h]) => peca(cil(r, r, h, 14), cor, x, y, h / 2, em));
  const MINI = {
    refinarias: () => junta([...tanques([[-30, -20, 9, 12], [-8, -22, 9, 12], [-30, 2, 9, 12], [-8, 0, 9, 12]]),
      peca(cil(3, 3, 46, 10), COR.aco, 20, -10, 23, em), peca(cil(4, 4, 34, 10), COR.aco, 30, 6, 17, em),
      peca(caixa(26, 18, 10), COR.modulo, 22, 22, 5), peca(cil(1, 1, 60, 6), COR.aco, 40, -26, 30, em)]),
    terminais_liq: () => junta(tanques([[-18, -18, 10, 10], [6, -18, 10, 10], [-18, 6, 10, 10], [6, 6, 10, 10], [30, -6, 8, 9]])),
    terminais_gnl: () => junta([peca(new THREE.SphereGeometry(13, 16, 10), T.tanque, -16, 0, 14), peca(new THREE.SphereGeometry(13, 16, 10), T.tanque, 16, 0, 14),
      peca(caixa(60, 10, 4), COR.aco, 0, 22, 2)]),
    upgn: () => junta([peca(cil(3, 3, 34, 10), COR.aco, -10, 0, 17, em), peca(cil(3, 3, 26, 10), COR.aco, 0, 8, 13, em),
      peca(new THREE.SphereGeometry(8, 14, 9), T.tanque, 16, -6, 9), peca(caixa(20, 14, 8), COR.modulo, 0, -14, 4)]),
    petroquimicas: () => junta([peca(cil(2.5, 2.5, 50, 8), COR.aco, -12, 0, 25, em), peca(cil(2.5, 2.5, 40, 8), COR.aco, -2, 6, 20, em),
      peca(cil(2.5, 2.5, 44, 8), COR.aco, 8, -4, 22, em), peca(caixa(30, 18, 10), COR.modulo, 4, 18, 5)]),
    formuladores: () => junta(tanques([[-8, 0, 7, 8], [8, 0, 7, 8]])),
    etanol: () => junta([...tanques([[-14, -10, 7, 16], [-14, 8, 7, 16]], T.tanque), peca(caixa(26, 20, 12), T.cana, 10, 0, 6),
      peca(cil(1.8, 2.4, 40, 8), COR.aco, 20, 12, 20, em)]),
    biodiesel: () => junta([...tanques([[-10, 0, 6, 12], [4, 0, 6, 12], [18, 0, 6, 12]], T.verde), peca(caixa(18, 14, 8), COR.modulo, 4, 16, 4)]),
    biometano: () => junta([peca(new THREE.SphereGeometry(14, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), T.verde, 0, 0, 0, em),
      peca(new THREE.SphereGeometry(10, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), T.verde, 26, 0, 0, em), peca(cil(1, 1, 14, 6), COR.aco, -18, 10, 7, em)]),
    postos: () => junta([peca(caixa(22, 14, 1.2), T.teto, 0, 0, 6), ...[[-6, 0], [6, 0]].flatMap(([x, y]) => [peca(cil(0.6, 0.6, 6, 6), COR.aco, x, y, 3, em),
      peca(caixa(1.6, 1, 2.2), T.azul, x, y + 3, 1.1)]), peca(caixa(10, 8, 4), COR.modulo, 0, -12, 2)]),
  };
  MINI.ppgn = MINI.upgn; MINI.solventes = MINI.formuladores;
  const RAIO_T = { refinarias: 50, terminais_liq: 40, terminais_gnl: 32, upgn: 26, ppgn: 26, petroquimicas: 28, formuladores: 16, solventes: 16,
    etanol: 28, biodiesel: 26, biometano: 36, postos: 14 };
  const geoT = {}, terra = {};
  const matT = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x262626 });
  function tetos(lista, raioDe) {   // vizinho mais próximo por grade: O(n) para os 3 mil postos
    const G = 2000, grade = new Map(), k = (x, y) => `${Math.floor(x / G)},${Math.floor(y / G)}`;
    for (const it of lista) { const c = k(it.x, it.y); (grade.get(c) || grade.set(c, []).get(c)).push(it); }
    for (const it of lista) {
      let d = 20000; const gx = Math.floor(it.x / G), gy = Math.floor(it.y / G);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of grade.get(`${gx + i},${gy + j}`) || []) if (b !== it) d = Math.min(d, Math.hypot(it.x - b.x, it.y - b.y));
      it.teto = Math.max(1, (0.42 * d) / raioDe(it));
    }
  }
  function poeTerra(id, feats) {
    if (terra[id]) { cena.remove(terra[id]); terra[id].dispose(); }
    if (!feats.length) { delete terra[id]; return; }
    geoT[id] ||= MINI[id]();
    const lista = feats.map((f, i) => { const [x, y] = local(...f.geometry.coordinates); return { x, y, rumo: (i * 0.73) % (Math.PI / 2) }; });
    tetos(lista, () => RAIO_T[id]);
    const im = new THREE.InstancedMesh(geoT[id], matT, lista.length);
    im.frustumCulled = false; im.userData.lista = lista; im.visible = true;
    cena.add(im); terra[id] = im; escalaAnt = -1;
  }

  const camera = new THREE.Camera();
  let renderer = null, escalaAnt = -1;
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  const base = new THREE.Matrix4().makeTranslation(o.x, o.y, o.z).scale(new THREE.Vector3(m, -m, m));
  const t0 = performance.now();

  function posiciona(esc) {
    const escT = esc * 0.95;   // em terra, o modelinho é um ícone: menor que a plataforma
    for (const im of Object.values(terra)) {
      im.userData.lista.forEach((it, i) => { q.setFromAxisAngle(Z, it.rumo); v.set(it.x, it.y, 0); s.setScalar(Math.min(escT, it.teto)); im.setMatrixAt(i, mt.compose(v, q, s)); });
      im.instanceMatrix.needsUpdate = true;
    }
    for (const im of Object.values(malhas)) {
      im.userData.lista.forEach((it, i) => {
        q.setFromAxisAngle(Z, it.rumo); v.set(it.x, it.y, 0); s.setScalar(Math.min(esc, it.teto));
        im.setMatrixAt(i, mt.compose(v, q, s));
      });
      im.instanceMatrix.needsUpdate = true;
    }
  }
  function chamaTremendo(esc, tt) {
    itens.forEach((it, i) => {
      const f = FLARE[it.mod], e = Math.min(esc, it.teto);
      if (!f) { chamas.setMatrixAt(i, mt.makeScale(0, 0, 0)); return; }
      const tam = (9 + Math.sqrt(it.bbl) * 0.11) * (1 + 0.18 * Math.sin(tt * 9 + i * 1.7) + 0.08 * Math.sin(tt * 23 + i));
      const c = Math.cos(it.rumo), sn = Math.sin(it.rumo);
      v.set(it.x + (f[0] * c - f[1] * sn) * e, it.y + (f[0] * sn + f[1] * c) * e, f[2] * e);
      s.set(tam * 0.35 * e, tam * 0.35 * e, tam * e); q.identity();
      chamas.setMatrixAt(i, mt.compose(v, q, s));
    });
    chamas.instanceMatrix.needsUpdate = true;
  }

  const camada = {
    id: 'plataformas-3d', type: 'custom', renderingMode: '3d',
    onAdd(map, gl) {
      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
      renderer.autoClear = false;
    },
    render(gl, matriz) {
      // de longe o 3D não desenha (ficam os ícones 2D, que somem entre z10 e z12) e não pede quadro novo
      if (mapa.getZoom() < 8) return;
      // metros por pixel no centro: a plataforma nunca fica menor que ALVO_PX na tela
      const z = mapa.getZoom(), mpp = 40075016 * Math.cos(mapa.getCenter().lat * Math.PI / 180) / (512 * 2 ** z);
      const esc = Math.max(1, (ALVO_PX * mpp) / 80);
      if (Math.abs(esc - escalaAnt) / esc > 0.01) { posiciona(esc); escalaAnt = esc; }
      const cc = mapa.getCenter(), [cx, cy] = local(cc.lng, cc.lat);
      aguaPerto(cx, cy, esc);
      const tt = (performance.now() - t0) / 1000;
      chamaTremendo(esc, tt);
      aguaMat.uniforms.t.value = tt;
      risers.scale.set(1, 1, Math.max(1, esc * 0.6));
      camera.projectionMatrix = new THREE.Matrix4().fromArray(matriz).multiply(base);
      renderer.resetState();
      renderer.render(cena, camera);
      mapa.triggerRepaint();
    },
    onRemove() { renderer?.dispose(); },
  };
  return { camada, itens, poeTerra, mostra: (id, on) => { if (terra[id]) { terra[id].visible = on; mapa.triggerRepaint(); } } };
}
