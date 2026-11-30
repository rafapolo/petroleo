/* Gabarito da suíte da plataforma (molde: tocador/atlas, rios-do-brasil, electra). Copiar para tests/ do projeto.
     SITE_URL=http://localhost:PORTA/ bun test tests/plataforma.test.ts
   Sem SITE_URL, testa a demo da skill. PRONTO: expressão JS que fica verdadeira quando o site terminou de abrir
   (ex.: "window.__estado"). Roda em chromium E webkit (Safari é onde o celular quebra primeiro), desktop e celular.
   Só os navegadores do Playwright: nunca channel:"chrome". Preparar: bunx playwright install chromium webkit */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { chromium, webkit, type Browser, type BrowserContextOptions, type Page } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { join } from "node:path";

const PRONTO = process.env.PRONTO ?? "document.readyState === 'complete'";
const TELAS: Record<string, BrowserContextOptions> = {
  desktop: { viewport: { width: 1280, height: 800 } },
  celular: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};
// WebGL por software no chromium sem tela (MapLibre e three.js não abrem sem ele)
const MOTORES = { chromium: () => chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), webkit: () => webkit.launch() };

let base = process.env.SITE_URL ?? "", servidor: ReturnType<typeof Bun.serve> | null = null;
const navs: Record<string, Browser> = {};
beforeAll(async () => {
  if (!base) {
    servidor = Bun.serve({ port: 0, fetch: async (r) => {
      const f = Bun.file(join(import.meta.dir, new URL(r.url).pathname));
      return (await f.exists()) ? new Response(f) : new Response("", { status: 404 });
    } });
    base = `http://localhost:${servidor.port}/demo.html`;
  }
  for (const [n, abre] of Object.entries(MOTORES)) navs[n] = await abre();
});
afterAll(async () => { try { await Promise.all(Object.values(navs).map((b) => b.close())); } finally { servidor?.stop(true); } });

async function abre(motor: string, tela: string, f: (pg: Page, erros: string[]) => Promise<void>) {
  const c = await navs[motor].newContext({ ...TELAS[tela], serviceWorkers: "block" });
  try {
    const pg = await c.newPage(), erros: string[] = [];
    pg.on("pageerror", (e) => erros.push(e.message));
    pg.on("console", (m) => { if (m.type() === "error") erros.push(m.text()); });
    await pg.goto(base, { waitUntil: "domcontentloaded" });
    await pg.waitForFunction(PRONTO, null, { timeout: 30000 });
    await pg.waitForTimeout(800);
    await f(pg, erros);
  } finally { await c.close(); }
}

// o que o dedo ou o ponteiro alcança: visível, dentro da tela e não coberto por outra coisa no centro
const ALVOS = `(() => [...document.querySelectorAll('button, [role=button], summary, select, input:not([type=hidden]):not([type=range]), [role=tab]')]
  .filter((e) => !e.closest('[data-alvo-livre]'))
  .map((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if (!r.width || !r.height || s.visibility === 'hidden' || +s.opacity === 0 || r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) return null;
    const cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
    const topo = document.elementFromPoint(cx, cy);
    if (!topo || !(e === topo || e.contains(topo) || topo.contains(e))) return null;
    return { nome: (e.id ? '#' + e.id : e.tagName.toLowerCase()) + ' ' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top) };
  }).filter(Boolean))()`;

for (const motor of Object.keys(MOTORES)) for (const tela of Object.keys(TELAS)) describe(`${motor} · ${tela}`, () => {
  test("abre sem erro no console e sem rolagem de lado", () => abre(motor, tela, async (pg, erros) => {
    const lado = await pg.evaluate("document.documentElement.scrollWidth - innerWidth");
    expect(lado).toBeLessThanOrEqual(0);
    expect(erros).toEqual([]);
  }), 60000);

  test("o canto tem ▶ Tour · Sobre · ♪ · PT|EN, nessa ordem e na mesma linha", () => abre(motor, tela, async (pg) => {
    const canto = await pg.evaluate(`[...document.querySelectorAll('#canto > *')].filter((e) => e.getBoundingClientRect().width)
      .map((e) => ({ id: e.id, x: e.getBoundingClientRect().left, y: Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2) }))`) as { id: string; x: number; y: number }[];
    const ordem = ["btTour", "btNotas", "btSom", "linguas"];
    const vistos = canto.map((c) => c.id).filter((id) => ordem.includes(id));
    expect(vistos).toEqual(ordem.filter((id) => vistos.includes(id)));
    expect(vistos).toContain("btNotas");
    expect(canto.map((c) => c.x)).toEqual([...canto.map((c) => c.x)].sort((a, b) => a - b));
    expect(Math.max(...canto.map((c) => c.y)) - Math.min(...canto.map((c) => c.y))).toBeLessThanOrEqual(1);   // mesmo eixo
  }), 60000);

  if (tela === "celular") test("alvos de toque com pelo menos 44 × 44 px", () => abre(motor, tela, async (pg) => {
    const pequenos = (await pg.evaluate(ALVOS) as { nome: string; w: number; h: number }[]).filter((a) => a.w < 44 || a.h < 44);
    expect(pequenos.map((a) => `${a.nome} ${a.w}×${a.h}`)).toEqual([]);
  }), 60000);

  if (motor === "chromium") {
    test("barras de rolagem pelo ::-webkit-scrollbar (scrollbar-color/width só no Firefox)", () => abre(motor, tela, async (pg) => {
      // o Chrome ignora o pseudo-elemento quando scrollbar-color ou scrollbar-width estão no elemento
      // scrollbar-color é herdada: acusa só onde é declarada (difere da do pai)
      const ruins = await pg.evaluate(`[...document.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e);
        const pai = e.parentElement ? getComputedStyle(e.parentElement).scrollbarColor : 'auto';
        return (s.scrollbarColor && s.scrollbarColor !== 'auto' && s.scrollbarColor !== pai) || s.scrollbarWidth === 'thin'; })
        .map((e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + [...e.classList].join('.')))`);
      expect(ruins).toEqual([]);
    }), 60000);

    test("acessibilidade: nada do WCAG 2 A e AA no axe", () => abre(motor, tela, async (pg) => {
      const r = await new AxeBuilder({ page: pg }).withTags(["wcag2a", "wcag2aa"]).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    }), 60000);
  }
});

describe("cabeça da página", () => {
  test("viewport do aparelho, sem travar o zoom de pinça, e cartão de compartilhar", () => abre("chromium", "desktop", async (pg) => {
    const h = await pg.evaluate(`({
      vp: document.querySelector('meta[name=viewport]')?.content || '',
      lang: document.documentElement.lang,
      tema: document.querySelectorAll('meta[name=theme-color]').length,
      og: !!document.querySelector('meta[property="og:image"]') && !!document.querySelector('meta[property="og:title"]'),
      tw: document.querySelector('meta[name="twitter:card"]')?.content,
      icone: !!document.querySelector('link[rel=icon]') && !!document.querySelector('link[rel=apple-touch-icon]'),
    })`) as Record<string, any>;
    expect(h.vp).toContain("width=device-width");
    expect(h.vp).toContain("viewport-fit=cover");
    expect(h.vp).not.toMatch(/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*[0-4](\.|,|$)/);   // WCAG 1.4.4
    expect(h.lang).toBeTruthy();
    expect(h.tema).toBeGreaterThanOrEqual(1);
    expect(h.og).toBe(true);
    expect(h.tw).toBe("summary_large_image");
    expect(h.icone).toBe(true);
  }), 60000);
});
