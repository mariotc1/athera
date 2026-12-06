figma.showUI(__html__, { width: 380, height: 390 });

const FLOW_ORDER = ['Primeros pasos', 'Día a día', 'Entrenar', 'Biblioteca', 'Progreso', 'Perfil', 'Asistente'];
const COLORS = {
  bg: '#080A09',
  surface: '#151816',
  surface2: '#1C201D',
  text: '#F2F3EF',
  text2: '#A3A9A1',
  text3: '#81887E',
  accent: '#C6F06A',
  accentText: '#12160D',
  danger: '#F07171',
  success: '#4ADE80',
};

function rgb(hex) {
  const h = hex.replace('#', '');
  return { r: parseInt(h.slice(0,2),16)/255, g: parseInt(h.slice(2,4),16)/255, b: parseInt(h.slice(4,6),16)/255 };
}
function solid(hex) { return [{ type: 'SOLID', color: rgb(hex) }]; }
function b64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
async function loadFont(style) {
  try { await figma.loadFontAsync({ family: 'Inter', style }); return { family: 'Inter', style }; }
  catch (e) { return { family: 'Inter', style: 'Regular' }; }
}
let FONT_REGULAR, FONT_BOLD;
function makeText(chars, { size = 16, bold = false, color = COLORS.text, width = null, lineHeight = null } = {}) {
  const t = figma.createText();
  t.fontName = bold ? FONT_BOLD : FONT_REGULAR;
  t.characters = chars;
  t.fontSize = size;
  t.fills = solid(color);
  if (lineHeight) t.lineHeight = { value: lineHeight, unit: 'PIXELS' };
  if (width) { t.textAutoResize = 'HEIGHT'; t.resize(width, Math.max(size * 1.4, 20)); }
  return t;
}
function addPhone(parent, item, x, y, width) {
  const h = width * 852 / 393;
  const phone = figma.createFrame();
  phone.name = item ? item.title : 'Pantalla';
  phone.resize(width, h);
  phone.x = x; phone.y = y;
  phone.cornerRadius = width * 0.11;
  phone.clipsContent = true;
  phone.fills = solid(COLORS.surface);
  phone.strokes = solid('#2A302B');
  phone.strokeWeight = 2;
  parent.appendChild(phone);
  if (item) {
    const img = figma.createImage(b64ToBytes(item.base64));
    const rect = figma.createRectangle();
    rect.name = 'screenshot';
    rect.resize(width, h);
    rect.fills = [{ type: 'IMAGE', scaleMode: 'FILL', imageHash: img.hash }];
    phone.appendChild(rect);
  }
  return phone;
}

figma.ui.onmessage = async (msg) => {
  if (msg.type !== 'import') return;
  try {
    FONT_REGULAR = await loadFont('Regular');
    FONT_BOLD = await loadFont('Bold');
    const images = msg.images;
    const byId = new Map(images.map(i => [i.id, i]));
    const byFlow = new Map();
    for (const item of images) {
      const flow = item.flow || 'Pantallas';
      if (!byFlow.has(flow)) byFlow.set(flow, []);
      byFlow.get(flow).push(item);
    }

    const root = figma.createFrame();
    root.name = 'ATHÉRA — Pantallas y flujos';
    root.layoutMode = 'VERTICAL';
    root.primaryAxisSizingMode = 'AUTO';
    root.counterAxisSizingMode = 'AUTO';
    root.itemSpacing = 100;
    root.paddingLeft = 80; root.paddingRight = 80; root.paddingTop = 80; root.paddingBottom = 80;
    root.fills = solid(COLORS.bg);

    // --- Cover ---
    const cover = figma.createFrame();
    cover.name = 'Portada';
    cover.resize(1600, 900);
    cover.clipsContent = true;
    cover.fills = solid(COLORS.bg);
    root.appendChild(cover);

    const bar = figma.createRectangle();
    bar.name = 'accent bar';
    bar.resize(8, 420);
    bar.x = 80; bar.y = 190;
    bar.fills = solid(COLORS.accent);
    cover.appendChild(bar);

    const kicker = makeText('TRAIN WITH PURPOSE', { size: 15, bold: true, color: COLORS.accent });
    kicker.x = 120; kicker.y = 170; cover.appendChild(kicker);
    const title = makeText('ATHÉRA', { size: 118, bold: true, color: COLORS.text });
    title.x = 112; title.y = 208; cover.appendChild(title);
    const subtitle = makeText('Rediseño UI/UX · Pantallas y flujos', { size: 34, bold: false, color: COLORS.text2, width: 640 });
    subtitle.x = 120; subtitle.y = 382; cover.appendChild(subtitle);
    const meta = makeText(`${images.length} pantallas · ${byFlow.size} flujos · Diciembre 2026`, { size: 18, bold: true, color: COLORS.text3 });
    meta.x = 120; meta.y = 450; cover.appendChild(meta);
    const note = makeText('Modo oscuro profundo, acento volt y una jerarquía pensada para decidir en segundos.', { size: 18, color: COLORS.text3, width: 560, lineHeight: 28 });
    note.x = 120; note.y = 500; cover.appendChild(note);

    const coverIds = ['home', 'active-sets', 'progress'];
    coverIds.forEach((id, i) => {
      const item = byId.get(id);
      if (item) addPhone(cover, item, 790 + i * 250, 150, 220);
    });

    // --- Design system ---
    const ds = figma.createFrame();
    ds.name = 'Sistema de diseño';
    ds.layoutMode = 'VERTICAL';
    ds.primaryAxisSizingMode = 'AUTO';
    ds.counterAxisSizingMode = 'AUTO';
    ds.itemSpacing = 30;
    ds.fills = [];
    root.appendChild(ds);
    const dsTitle = makeText('Sistema de diseño', { size: 40, bold: true, color: COLORS.text });
    ds.appendChild(dsTitle);
    const dsNote = makeText('Tokens compartidos por toda la app. El tema oscuro es el modo principal; el claro conserva la misma estructura.', { size: 16, color: COLORS.text2, width: 720, lineHeight: 24 });
    ds.appendChild(dsNote);

    const swatches = figma.createFrame();
    swatches.name = 'Color tokens';
    swatches.layoutMode = 'HORIZONTAL';
    swatches.primaryAxisSizingMode = 'AUTO';
    swatches.counterAxisSizingMode = 'AUTO';
    swatches.itemSpacing = 20;
    swatches.fills = [];
    ds.appendChild(swatches);
    const tokenList = [
      ['bg', COLORS.bg], ['surface', COLORS.surface], ['surface-2', COLORS.surface2],
      ['accent', COLORS.accent], ['text', COLORS.text], ['text-2', COLORS.text2],
      ['text-3', COLORS.text3], ['danger', COLORS.danger], ['success', COLORS.success],
    ];
    for (const [name, hex] of tokenList) {
      const cell = figma.createFrame();
      cell.layoutMode = 'VERTICAL';
      cell.primaryAxisSizingMode = 'AUTO';
      cell.counterAxisSizingMode = 'AUTO';
      cell.itemSpacing = 8;
      cell.fills = [];
      swatches.appendChild(cell);
      const sw = figma.createRectangle();
      sw.resize(150, 96);
      sw.cornerRadius = 16;
      sw.fills = solid(hex);
      sw.strokes = solid('#2A302B');
      sw.strokeWeight = 1;
      cell.appendChild(sw);
      cell.appendChild(makeText(name, { size: 14, bold: true, color: COLORS.text }));
      cell.appendChild(makeText(hex, { size: 12, color: COLORS.text3 }));
    }

    const typeRow = figma.createFrame();
    typeRow.name = 'Tipografía';
    typeRow.layoutMode = 'VERTICAL';
    typeRow.primaryAxisSizingMode = 'AUTO';
    typeRow.counterAxisSizingMode = 'AUTO';
    typeRow.itemSpacing = 14;
    typeRow.fills = [];
    ds.appendChild(typeRow);
    const typeSamples = [
      ['Display · 40 / Bold', 40, true],
      ['Título · 24 / Bold', 24, true],
      ['Cuerpo · 15 / Regular', 15, false],
      ['Caption · 13 / Medium', 13, false],
    ];
    for (const [label, size, bold] of typeSamples) {
      const line = figma.createFrame();
      line.layoutMode = 'HORIZONTAL';
      line.primaryAxisSizingMode = 'AUTO';
      line.counterAxisSizingMode = 'AUTO';
      line.itemSpacing = 24;
      line.fills = [];
      line.appendChild(makeText(label, { size: 12, color: COLORS.text3, width: 180 }));
      line.appendChild(makeText('Entrena con intención', { size, bold, color: COLORS.text }));
      typeRow.appendChild(line);
    }

    // --- Flow sections ---
    let total = 0;
    const ordered = [...byFlow.keys()].sort((a, b) => {
      const ia = FLOW_ORDER.indexOf(a), ib = FLOW_ORDER.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    for (const flow of ordered) {
      const items = byFlow.get(flow);
      const section = figma.createFrame();
      section.name = flow;
      section.layoutMode = 'VERTICAL';
      section.primaryAxisSizingMode = 'AUTO';
      section.counterAxisSizingMode = 'AUTO';
      section.itemSpacing = 30;
      section.fills = [];
      root.appendChild(section);

      const flowTitle = makeText(flow, { size: 42, bold: true, color: COLORS.text });
      section.appendChild(flowTitle);
      const count = makeText(`${items.length} pantallas`, { size: 14, bold: true, color: COLORS.accent });
      section.appendChild(count);

      const row = figma.createFrame();
      row.name = `${flow} / pantallas`;
      row.layoutMode = 'HORIZONTAL';
      row.primaryAxisSizingMode = 'AUTO';
      row.counterAxisSizingMode = 'AUTO';
      row.itemSpacing = 36;
      row.paddingTop = 8;
      row.fills = [];
      section.appendChild(row);

      for (const item of items) {
        const col = figma.createFrame();
        col.name = item.title;
        col.layoutMode = 'VERTICAL';
        col.primaryAxisSizingMode = 'AUTO';
        col.counterAxisSizingMode = 'AUTO';
        col.itemSpacing = 12;
        col.fills = [];
        row.appendChild(col);

        addPhone(col, item, 0, 0, 393);

        const label = makeText(item.title, { size: 18, bold: true, color: COLORS.text, width: 393 });
        col.appendChild(label);
        const desc = makeText(item.description || '', { size: 13, color: COLORS.text3, width: 393, lineHeight: 20 });
        col.appendChild(desc);
        total++;
      }
    }

    figma.currentPage.appendChild(root);
    figma.viewport.scrollAndZoomIntoView([root]);
    figma.ui.postMessage({ type: 'done', count: total });
  } catch (err) {
    figma.ui.postMessage({ type: 'error', message: String((err && err.message) || err) });
  }
};
