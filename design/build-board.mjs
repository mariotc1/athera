import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const screens = JSON.parse(fs.readFileSync(path.join(root, 'design/screens.json'), 'utf8'));
const flowOrder = ['Primeros pasos', 'Inicio', 'Plan semanal · Empezar', 'Plan semanal · Con Atlas', 'Plan semanal · A mi manera', 'Plan semanal · Tu semana', 'Entrenar', 'Biblioteca', 'Progreso', 'Coach', 'Compartir', 'Perfil', 'Tema claro'];
const byFlow = new Map();
for (const s of screens) {
  if (!byFlow.has(s.flow)) byFlow.set(s.flow, []);
  byFlow.get(s.flow).push(s);
}
const ordered = [...byFlow.keys()].sort((a, b) => {
  const ia = flowOrder.indexOf(a), ib = flowOrder.indexOf(b);
  return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
});

const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slug = (v) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const tokens = [
  ['bg', '#080A09', 'Fondo principal'],
  ['surface', '#151816', 'Tarjetas y hojas'],
  ['surface-2', '#1C201D', 'Superficie elevada'],
  ['accent', '#C6F06A', 'Acento volt'],
  ['text', '#F2F3EF', 'Texto principal'],
  ['text-2', '#A3A9A1', 'Texto secundario'],
  ['text-3', '#81887E', 'Texto terciario'],
  ['danger', '#F07171', 'Error / destructivo'],
  ['success', '#4ADE80', 'Éxito'],
];

const flowNotes = {
  'Primeros pasos': 'Del dolor real (no sé qué toca, no recuerdo cuánto levanté, no sé si avanzo) a la primera serie apuntada en menos de un minuto, guiados por Atlas.',
  'Inicio': 'El día de hoy en un vistazo: qué toca, cómo va la semana y qué dice Atlas.',
  'Plan semanal · Empezar': 'Sin plan, solo las formas de crearlo: con Atlas, a mi manera o aprendiendo con un ejemplo.',
  'Plan semanal · Con Atlas': 'Atlas pregunta lo justo, monta la semana delante del usuario y la explica antes de guardar.',
  'Plan semanal · A mi manera': 'Día a día: qué entrenas, los ejercicios (o los que propone Atlas) y listo.',
  'Plan semanal · Tu semana': 'La semana del día a día: lo que toca, los descansos, la semana que se repite y el análisis de Atlas.',
  'Entrenar': 'Del inicio al cierre: series, descanso, valoración y resumen.',
  'Biblioteca': 'Encontrar el ejercicio correcto y entender su técnica.',
  'Progreso': 'Datos reales convertidos en evidencia y decisiones.',
  'Tema claro': 'El tema claro sin deslumbrar: gris cálido suave, tarjetas separadas por luz, lima de marca en los rellenos y verde profundo para leer.',
  'Compartir': 'Tarjetas en formato historia generadas en el móvil: logo, qué es de un vistazo (entreno de hoy, resumen semanal o del mes), músculos por carga, tres cifras centradas y medallas. Se comparten con el enlace a la app. Imágenes a tamaño real en design/share-cards/.',
  'Coach': 'Atlas responde a tres preguntas con tus datos: qué hago hoy, cómo voy y qué mejoro. Cada respuesta, en su bocadillo; los datos, al tocar.',
  'Perfil': 'Identidad, objetivos, medidas y control total de los datos.',
  'Color de la app': 'Ocho paletas cerradas, ajustadas para claro y oscuro: botones, anillos, halo y Atlas cambian; el código de colores del cuerpo, las medallas y el logo, no.',
  'Semana de descarga': 'Atlas la propone solo cuando toca, explica por qué y qué cambia, y aligera las sesiones de esa semana sin tocar el plan, que vuelve solo al acabar.',
};

const coverIds = ['home', 'active-sets', 'progress'];
const cover = coverIds.map((id) => screens.find((s) => s.id === id)).filter(Boolean);

const flowsHtml = ordered.map((flow, index) => {
  const items = byFlow.get(flow);
  const steps = items.map((s) => esc(s.title)).join('<span class="arrow">→</span>');
  return `
    <section class="flow" id="flow-${slug(flow)}">
      <div class="flow-head">
        <div class="flow-kicker">Flujo ${String(index + 1).padStart(2, '0')}</div>
        <h2>${esc(flow)}</h2>
        <p>${esc(flowNotes[flow] || 'Pantallas clave del flujo.')}</p>
      </div>
      <div class="steps">${steps}</div>
      <div class="grid">
        ${items.map((s, i) => `
          <figure class="phone-card">
            <div class="phone">
              <img src="screens/${encodeURIComponent(s.id)}.jpg" alt="${esc(s.title)}" />
            </div>
            <figcaption>
              <span class="num">${String(i + 1).padStart(2, '0')}</span>
              <span class="name">${esc(s.title)}</span>
              <span class="desc">${esc(s.description)}</span>
            </figcaption>
          </figure>`).join('')}
      </div>
    </section>`;
}).join('');

const html = `<!doctype html>
<html lang="es">
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>ATHÉRA — Pantallas y flujos</title>
<style>
  :root {
    --bg: #080a09; --surface: #151816; --surface-2: #1c201d; --surface-3: #252a26;
    --text: #f2f3ef; --text-2: #a3a9a1; --text-3: #81887e;
    --accent: #c6f06a; --accent-text: #12160d; --border: #232824; --border-strong: #363d37;
    --danger: #f07171; --success: #4ade80;
    --radius: 28px;
  }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body { margin: 0; background: var(--bg); color: var(--text); font: 15px/1.5 Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  body::before { content: ""; position: fixed; inset: 0; pointer-events: none; background:
    radial-gradient(900px 500px at 85% -10%, rgb(198 240 106 / .10), transparent 60%),
    radial-gradient(700px 500px at 0% 15%, rgb(198 240 106 / .045), transparent 60%); }
  a { color: inherit; }
  .wrap { width: min(1280px, calc(100% - 40px)); margin: 0 auto; }
  .cover { position: relative; padding: clamp(56px, 9vw, 120px) 0 72px; overflow: hidden; }
  .cover-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, .9fr); gap: 48px; align-items: center; }
  .kicker { color: var(--accent); font-size: 12px; font-weight: 800; letter-spacing: .22em; text-transform: uppercase; }
  h1 { margin: 14px 0 8px; font-size: clamp(72px, 12vw, 148px); line-height: .82; letter-spacing: -.06em; }
  .cover h2 { margin: 0; max-width: 560px; font-size: clamp(22px, 3vw, 36px); line-height: 1.15; letter-spacing: -.03em; font-weight: 600; color: var(--text-2); }
  .cover p { max-width: 580px; color: var(--text-3); font-size: 16px; }
  .meta-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 28px; }
  .pill { border: 1px solid var(--border-strong); background: rgb(21 24 22 / .75); border-radius: 999px; padding: 8px 12px; font-size: 12px; font-weight: 700; color: var(--text-2); }
  .pill.accent { color: var(--accent-text); background: var(--accent); border-color: var(--accent); }
  .cover-phones { display: flex; justify-content: center; align-items: center; gap: 14px; transform: rotate(-3deg); }
  .cover-phones .phone { width: 30%; }
  .phone { border-radius: var(--radius); border: 1px solid var(--border-strong); background: var(--surface); box-shadow: 0 24px 80px rgb(0 0 0 / .55), inset 0 1px 0 rgb(255 255 255 / .04); overflow: hidden; }
  .phone img { display: block; width: 100%; height: auto; }
  nav.toc { position: sticky; top: 0; z-index: 20; backdrop-filter: blur(18px); background: rgb(8 10 9 / .82); border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
  nav.toc .wrap { display: flex; gap: 8px; overflow-x: auto; padding: 10px 0; scrollbar-width: none; }
  nav.toc a { flex: none; text-decoration: none; font-size: 12px; font-weight: 700; color: var(--text-2); padding: 8px 12px; border-radius: 999px; border: 1px solid transparent; }
  nav.toc a:hover { color: var(--text); border-color: var(--border-strong); background: var(--surface-2); }
  main { padding: 24px 0 96px; }
  .flow { padding: 64px 0 24px; border-top: 1px solid var(--border); }
  .flow:first-child { border-top: 0; }
  .flow-head { max-width: 760px; }
  .flow-kicker { color: var(--accent); font-size: 11px; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; }
  .flow h2 { margin: 8px 0 6px; font-size: clamp(32px, 5vw, 56px); letter-spacing: -.04em; line-height: 1; }
  .flow-head p { margin: 0; color: var(--text-3); font-size: 16px; }
  .steps { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 24px 0 26px; color: var(--text-2); font-size: 12px; font-weight: 700; }
  .arrow { color: var(--accent); padding: 0 2px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 28px 22px; }
  .phone-card { margin: 0; min-width: 0; }
  .phone-card .phone { transition: transform .25s ease, border-color .25s ease, box-shadow .25s ease; }
  .phone-card:hover .phone { transform: translateY(-4px); border-color: #465247; box-shadow: 0 30px 90px rgb(0 0 0 / .65); }
  figcaption { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 4px 10px; margin-top: 12px; align-items: baseline; }
  .num { color: var(--accent); font: 700 11px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; }
  .name { font-weight: 700; font-size: 14px; letter-spacing: -.01em; }
  .desc { grid-column: 2; color: var(--text-3); font-size: 12px; line-height: 1.45; }
  .panel { margin-top: 64px; padding: clamp(24px, 4vw, 44px); border: 1px solid var(--border); border-radius: 32px; background: linear-gradient(180deg, rgb(28 32 29 / .8), rgb(21 24 22 / .6)); }
  .panel h2 { margin: 0 0 8px; font-size: clamp(28px, 4vw, 44px); letter-spacing: -.035em; }
  .panel > p { margin: 0 0 28px; color: var(--text-3); max-width: 720px; }
  .tokens { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 14px; }
  .token { border: 1px solid var(--border); border-radius: 18px; overflow: hidden; background: var(--surface); }
  .swatch { height: 72px; border-bottom: 1px solid var(--border); }
  .token div:last-child { padding: 10px 12px; }
  .token b { display: block; font-size: 12px; }
  .token span { color: var(--text-3); font: 11px/1.6 ui-monospace, SFMono-Regular, Menlo, monospace; }
  .type { display: grid; gap: 12px; margin-top: 28px; }
  .type-row { display: grid; grid-template-columns: 180px minmax(0, 1fr); gap: 18px; align-items: baseline; border-top: 1px solid var(--border); padding-top: 12px; }
  .type-row span { color: var(--text-3); font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
  .type-row:nth-child(1) strong { font-size: 40px; line-height: 1; letter-spacing: -.04em; }
  .type-row:nth-child(2) strong { font-size: 24px; line-height: 1.1; letter-spacing: -.03em; }
  .type-row:nth-child(3) strong { font-size: 15px; font-weight: 400; }
  .type-row:nth-child(4) strong { font-size: 13px; }
  .how { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-top: 24px; }
  .step-card { border: 1px solid var(--border); border-radius: 20px; background: var(--surface); padding: 18px; }
  .step-card b { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 999px; background: var(--accent); color: var(--accent-text); font-size: 12px; margin-bottom: 10px; }
  .step-card p { margin: 0; color: var(--text-2); font-size: 13px; }
  code { background: var(--surface-2); border: 1px solid var(--border); border-radius: 7px; padding: 2px 6px; font-size: 12px; color: var(--text); }
  .callout { margin-top: 22px; padding: 14px 16px; border-left: 3px solid var(--accent); background: rgb(198 240 106 / .06); border-radius: 0 14px 14px 0; color: var(--text-2); font-size: 13px; }
  footer { border-top: 1px solid var(--border); padding: 28px 0 48px; color: var(--text-3); font-size: 12px; }
  @media (max-width: 860px) {
    .cover-grid { grid-template-columns: 1fr; }
    .cover-phones { display: none; }
    .grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 22px 14px; }
    .phone { border-radius: 22px; }
    .type-row { grid-template-columns: 1fr; gap: 4px; }
  }
  @media print {
    nav.toc { display: none; }
    .flow { break-inside: avoid; }
    body::before { display: none; }
  }
</style>
<div class="cover">
  <div class="wrap cover-grid">
    <div>
      <div class="kicker">Train with purpose</div>
      <h1>ATHÉRA</h1>
      <h2>Rediseño UI/UX · Pantallas y flujos</h2>
      <p>Modo oscuro profundo, acento volt y una jerarquía pensada para decidir en segundos. ${screens.length} pantallas reales capturadas con emulación de iPhone 14 Pro.</p>
      <div class="meta-row">
        <span class="pill accent">${screens.length} pantallas</span>
        <span class="pill">${ordered.length} flujos</span>
        <span class="pill">Diciembre 2026</span>
        <span class="pill">React · PWA · local-first</span>
      </div>
    </div>
    <div class="cover-phones">
      ${cover.map((s) => `<div class="phone"><img src="screens/${encodeURIComponent(s.id)}.jpg" alt="${esc(s.title)}" /></div>`).join('')}
    </div>
  </div>
</div>
<nav class="toc"><div class="wrap">
  ${ordered.map((f) => `<a href="#flow-${slug(f)}">${esc(f)}</a>`).join('')}
  <a href="#sistema">Sistema</a>
  <a href="#figma">Figma</a>
</div></nav>
<main class="wrap">
  ${flowsHtml}
  <section class="panel" id="sistema">
    <div class="kicker">Design system</div>
    <h2>Tokens y tipografía</h2>
    <p>El tema oscuro es el modo principal. El acento volt se reserva para lo accionable y lo que mide progreso; el resto de la interfaz baja el ruido.</p>
    <div class="tokens">
      ${tokens.map(([name, hex, desc]) => `<div class="token"><div class="swatch" style="background:${hex}"></div><div><b>${name}</b><span>${hex} · ${desc}</span></div></div>`).join('')}
    </div>
    <div class="type">
      <div class="type-row"><span>Display</span><strong>Entrena con intención</strong></div>
      <div class="type-row"><span>Título</span><strong>La sesión de hoy</strong></div>
      <div class="type-row"><span>Cuerpo</span><strong>Registra cada serie y entiende cómo progresas.</strong></div>
      <div class="type-row"><span>Caption</span><strong>Última vez: 40 kg × 10 · RIR 2</strong></div>
    </div>
  </section>
  <section class="panel" id="figma">
    <div class="kicker">Entrega</div>
    <h2>Abrir en Figma</h2>
    <p>No había acceso directo a tu cuenta de Figma, así que la entrega es un plugin local que reconstruye el archivo en tu cuenta sin subir datos a ningún servidor.</p>
    <div class="how">
      <div class="step-card"><b>1</b><p>Abre Figma Desktop y entra en <code>Plugins → Development → Import plugin from manifest…</code>.</p></div>
      <div class="step-card"><b>2</b><p>Selecciona <code>design/figma-plugin/manifest.json</code>.</p></div>
      <div class="step-card"><b>3</b><p>Ejecuta el plugin y carga <code>design/screens.json</code> + la carpeta <code>design/screens-figma</code>.</p></div>
      <div class="step-card"><b>4</b><p>El plugin crea portada, sistema de diseño y una fila por flujo con todas las pantallas.</p></div>
    </div>
    <div class="callout">También puedes presentar este tablero directamente: es autónomo, se abre en cualquier navegador y usa las capturas reales de <code>design/screens</code>.</div>
  </section>
</main>
<footer><div class="wrap">ATHÉRA · Train with purpose · Pantallas capturadas del build local · Datos de ejemplo en el dispositivo.</div></footer>
</html>`;

fs.writeFileSync(path.join(root, 'design/board.html'), html);
console.log('Wrote design/board.html');
