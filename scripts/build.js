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

// JS: scripts locais na ordem da página, MapLibre já minificado entra como está
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>\n?/g)];
let js = "";
for (const [, src] of scripts) {
  const code = ler(src);
  js += (src.includes("vendor/maplibre") ? code : (await terser(code, { compress: { passes: 2 }, mangle: true, format: { comments: false } })).code) + "\n;";
}
const jsNome = `js/app.${hash(js)}.js`;
writeFileSync(join(DIST, jsNome), js);
for (const s of scripts) html = html.replace(s[0], "");
html = html.replace(/<link rel="preload" href="pipeline\/vendor\/maplibre[^>]+>/, `<link rel="preload" href="${jsNome}" as="script">`);
html = html.replace(/<link rel="preload" href="dados\/camadas.json"[^>]+>\n?/, "");
html = html.replace("</body>", `<script>window.__CAT=${JSON.stringify(cat)}</script><script src="${jsNome}"></script>\n` +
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

const kb = (n) => (n / 1024).toFixed(1) + " KB";
const gz = (p) => Bun.gzipSync(readFileSync(join(DIST, p))).length;
console.log(`index.html ${kb(statSync(join(DIST, "index.html")).size)} (${kb(gz("index.html"))} gzip)`);
console.log(`${jsNome} ${kb(statSync(join(DIST, jsNome)).size)} (${kb(gz(jsNome))} gzip)`);
const dados = cat.camadas.reduce((s, c) => s + c.bytes, 0);
console.log(`dados/ ${(dados / 1e6).toFixed(1)} MB em ${cat.camadas.length} camadas (PMTiles lidos por pedaços); sw petroleo-${sha}`);
