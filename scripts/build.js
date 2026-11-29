#!/usr/bin/env bun
// Build para o Pages, no molde do ../electra, com foco em tempo até o primeiro quadro:
//  - todo o JS (MapLibre, pmtiles, textos, app, tour, som) num arquivo só, minificado, com hash no nome
//    (cache imutável: quem volta não baixa de novo);
//  - o CSS e o catálogo de camadas embutidos na página (zero ida e volta antes do mapa);
//  - dados/ copiado como está: os nomes já trazem o hash do conteúdo; PMTiles é lido por pedaços.
import { minify } from "html-minifier-terser";
import { minify as terser } from "terser";
import { transform } from "lightningcss";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "fs";
import { join } from "path";

const ROOT = new URL("..", import.meta.url).pathname;
const DIST = join(ROOT, "dist");
rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, "js"), { recursive: true });
const ler = (p) => readFileSync(join(ROOT, p), "utf-8");
const hash = (s) => new Bun.CryptoHasher("sha256").update(s).digest("hex").slice(0, 8);
const sha = (process.env.GITHUB_SHA || Bun.spawnSync(["git", "rev-parse", "HEAD"], { cwd: ROOT }).stdout.toString().trim() || "dev").slice(0, 8);

let html = ler("index.html");
const cat = JSON.parse(ler("dados/camadas.json"));
for (const c of cat.camadas) if (!existsSync(join(ROOT, "dados", c.arquivo))) throw new Error(`dados/${c.arquivo} não existe: rode bun run dados`);

// JS em dois arquivos com hash: vendor (MapLibre + pmtiles, quase nunca muda) e app (o que muda a cada
// deploy). Quem volta só baixa o app de novo.
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>\n?/g)];
let vendor = "", app = "";
for (const [, src] of scripts) {
  const code = ler(src);
  if (src.includes("vendor/")) vendor += (src.includes("maplibre") ? code : (await terser(code, { compress: { passes: 2 }, mangle: true, format: { comments: false } })).code) + "\n;";
  else app += (await terser(code, { compress: { passes: 2 }, mangle: true, format: { comments: false } })).code + "\n;";
}
const vendorNome = `js/vendor.${hash(vendor)}.js`, jsNome = `js/app.${hash(app)}.js`;
writeFileSync(join(DIST, vendorNome), vendor);
writeFileSync(join(DIST, jsNome), app);
for (const s of scripts) html = html.replace(s[0], "");
html = html.replace(/<link rel="preload" href="pipeline\/vendor\/maplibre[^>]+>/, `<link rel="preload" href="${vendorNome}" as="script"><link rel="preload" href="${jsNome}" as="script">`);
html = html.replace(/<link rel="preload" href="dados\/camadas.json"[^>]+>\n?/, "");
html = html.replace("</body>", `<script>window.__CAT=${JSON.stringify(cat)}</script><script src="${vendorNome}"></script><script src="${jsNome}"></script>\n` +
  `<script>if(location.protocol!=='file:'&&'serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js'))</script></body>`);

// CSS: tudo embutido e minificado
const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">\n?/g)];
const cssTudo = links.map(([, h]) => ler(h)).join("\n");
const { code: cssMin } = transform({ filename: "x.css", code: Buffer.from(cssTudo), minify: true });
for (const l of links) html = html.replace(l[0], "");
html = html.replace("</head>", `<style>${cssMin}</style></head>`);

html = await minify(html, { collapseWhitespace: true, removeComments: true, removeRedundantAttributes: true,
  useShortDoctype: true, minifyJS: true, sortAttributes: true });
writeFileSync(join(DIST, "index.html"), html);

cpSync(join(ROOT, "dados"), join(DIST, "dados"), { recursive: true, filter: (f) => !f.endsWith(".md") });
const sw = ler("sw.js").replace(/^const V = '[^']*';/m, `const V = 'petroleo-${sha}';`);
writeFileSync(join(DIST, "sw.js"), (await terser(sw, { toplevel: true, compress: { passes: 2 }, mangle: true })).code);
for (const f of ["favicon.svg", "apple-touch-icon.png", "icon-512.png", "manifest.webmanifest", "og.jpg", "robots.txt"])
  if (existsSync(join(ROOT, f))) copyFileSync(join(ROOT, f), join(DIST, f));
if (existsSync(join(ROOT, "tour"))) cpSync(join(ROOT, "tour"), join(DIST, "tour"), { recursive: true });
writeFileSync(join(DIST, ".nojekyll"), "");
// 3D: só baixa quando o visitante liga; o three.js vai como veio (já minificado)
mkdirSync(join(DIST, "pipeline", "vendor"), { recursive: true });
copyFileSync(join(ROOT, "pipeline/vendor/three-0.170.0.module.min.js"), join(DIST, "pipeline/vendor/three-0.170.0.module.min.js"));
writeFileSync(join(DIST, "tres.js"), (await terser(ler("tres.js"), { module: true, compress: { passes: 2 }, mangle: true })).code);

const kb = (n) => (n / 1024).toFixed(1) + " KB";
const gz = (p) => Bun.gzipSync(readFileSync(join(DIST, p))).length;
console.log(`index.html ${kb(statSync(join(DIST, "index.html")).size)} (${kb(gz("index.html"))} gzip)`);
for (const f of [vendorNome, jsNome]) console.log(`${f} ${kb(statSync(join(DIST, f)).size)} (${kb(gz(f))} gzip)`);
const dados = cat.camadas.reduce((s, c) => s + c.bytes, 0);
console.log(`dados/ ${(dados / 1e6).toFixed(1)} MB em ${cat.camadas.length} camadas (PMTiles lidos por pedaços); sw petroleo-${sha}`);
