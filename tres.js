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
  const boia = () => junta([peca(cil(12, 12, 6, 16), COR.boia, 0, 0, 2, em), peca(cil(1.5, 1.5, 14), COR.aco, 0, 0, 10, em)]);

  const MODELO = (tipo = '') => {
    const t = tipo.toUpperCase();
    if (t.startsWith('FIXA')) return 'jaqueta';
    if (t === 'FPSO') return 'fpso';
    if (t.includes('NAVIO') || t === 'FSO') return 'navio';
    if (t.includes('SEMI') || t === 'TLWP' || t === 'FPU') return 'semi';
    return 'boia';
  };
  const GEO = { jaqueta: jaqueta(), fpso: casco(), navio: casco(true), semi: semi(), boia: boia() };
  // altura do ponto do flare em cada modelo (para pôr a chama)
  const FLARE = { jaqueta: [52, 4, 58], fpso: [154, 0, 80], navio: [114, 0, 80], semi: [28, 0, 72], boia: [0, 0, 18] };

  const itens = plataformas.features.map((f, i) => {
    const p = f.properties, [x, y] = local(...f.geometry.coordinates), mod = MODELO(p.tipo);
    // casco gira com o vento e a corrente: rumo fixo por unidade, a partir do nome (sem aleatório)
    let h = 0; for (const ch of String(p.nome || i)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return { x, y, mod, rumo: mod === 'fpso' || mod === 'navio' ? 0.6 + ((h % 1000) / 1000 - 0.5) * 0.7 : (h % 4) * em,
      lamina: Math.max(0, +p.lamina || 0), bbl: Math.max(0, +p.bbl_dia || 0), nome: p.nome };
  });

  const cena = new THREE.Scene();
  cena.add(new THREE.HemisphereLight(0xeaf1ff, 0x1a2a38, 2.4)); cena.add(new THREE.AmbientLight(0xffffff, 0.9));
  const sol = new THREE.DirectionalLight(0xfff1dd, 3.2); sol.position.set(-0.6, -0.8, 1.2); cena.add(sol);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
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
    const dx = (k - 1.5) * 6;
    rp.push(it.x + dx, it.y, 0, it.x + dx * 3, it.y + (k % 2 ? 14 : -14), -it.lamina * VZ_RISER);
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  const risers = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: cores.riser, transparent: true, opacity: 0.55 }));
  risers.frustumCulled = false; cena.add(risers);
  // água: plano grande com ondulação e brilho do sol, translúcido, por cima dos risers
  const aguaMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, cor: { value: new THREE.Color(cores.agua) }, brilho: { value: new THREE.Color(cores.brilho) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform vec3 cor; uniform vec3 brilho; varying vec2 vP;
      float h(vec2 p){ return sin(p.x*0.011+t*1.3)*0.5 + sin(p.y*0.017-t*1.1)*0.35 + sin((p.x+p.y)*0.007+t*0.7)*0.6 + sin((p.x-p.y)*0.023+t*1.9)*0.2; }
      void main(){ vec2 e = vec2(6.0,0.0); vec3 n = normalize(vec3(h(vP-e.xy)-h(vP+e.xy), h(vP-e.yx)-h(vP+e.yx), 0.9));
        float s = pow(max(dot(n, normalize(vec3(-0.35,-0.5,0.8))),0.0), 60.0);
        gl_FragColor = vec4(cor + brilho*s, 0.2 + s*0.55); }`,
  });
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(1.6e6, 1.6e6, 1, 1), aguaMat);
  agua.position.set(0, -2e5, 0.5); agua.renderOrder = 2; cena.add(agua);

  const camera = new THREE.Camera();
  let renderer = null, escalaAnt = -1;
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  const base = new THREE.Matrix4().makeTranslation(o.x, o.y, o.z).scale(new THREE.Vector3(m, -m, m));
  const t0 = performance.now();

  function posiciona(esc) {
    for (const im of Object.values(malhas)) {
      im.userData.lista.forEach((it, i) => {
        q.setFromAxisAngle(Z, it.rumo); v.set(it.x, it.y, 0); s.setScalar(esc);
        im.setMatrixAt(i, mt.compose(v, q, s));
      });
      im.instanceMatrix.needsUpdate = true;
    }
  }
  function chamaTremendo(esc, tt) {
    itens.forEach((it, i) => {
      const f = FLARE[it.mod], tam = (9 + Math.sqrt(it.bbl) * 0.11) * (1 + 0.18 * Math.sin(tt * 9 + i * 1.7) + 0.08 * Math.sin(tt * 23 + i));
      const c = Math.cos(it.rumo), sn = Math.sin(it.rumo);
      v.set(it.x + (f[0] * c - f[1] * sn) * esc, it.y + (f[0] * sn + f[1] * c) * esc, f[2] * esc);
      s.set(tam * 0.35 * esc, tam * 0.35 * esc, tam * esc); q.identity();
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
      // metros por pixel no centro: a plataforma nunca fica menor que ALVO_PX na tela
      const z = mapa.getZoom(), mpp = 40075016 * Math.cos(mapa.getCenter().lat * Math.PI / 180) / (512 * 2 ** z);
      const esc = Math.max(1, (ALVO_PX * mpp) / 80);
      if (Math.abs(esc - escalaAnt) / esc > 0.01) { posiciona(esc); escalaAnt = esc; }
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
  return { camada, itens };
}
