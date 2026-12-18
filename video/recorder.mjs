/**
 * Grabador común de los vídeos: un iPhone emulado a 3× con sus zonas seguras (isla arriba, barra de
 * inicio abajo), capturas fijas y clips de interacción como capturas encadenadas a 3× (≈ 19–25 fps)
 * con el momento real de cada una y la posición de cada toque.
 */
import fs from 'node:fs';
import path from 'node:path';
import { openPhone } from '../design/capture-lib.mjs';

export async function openRecorder(out) {
  fs.mkdirSync(path.join(out, 'stills'), { recursive: true });
  const phone = await openPhone({ deviceScaleFactor: 3 });
  const { page } = phone;
  // La app deja su hueco como en el móvil y el vídeo dibuja la barra de estado encima.
  const device = await page.context().newCDPSession(page);
  await device.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34, left: 0, right: 0 } });

  const still = async (name) => {
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(out, 'stills', `${name}.png`) });
    console.log('✓ still', name);
  };

  /** Graba la pantalla mientras corre `fn`: fotogramas JPEG con su tiempo y los toques. */
  async function clip(name, fn) {
    const dir = path.join(out, 'clips', name);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const cdp = await page.context().newCDPSession(page);
    const frames = [];
    const taps = [];
    const start = Date.now();
    // El screencast de Chrome siempre entrega 1× (393 px): se encadenan capturas pidiendo el
    // recorte a escala 3 (sin tocar la emulación que usan los clics).
    let recording = true;
    const recorder = (async () => {
      while (recording) {
        const t = (Date.now() - start) / 1000;
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true, clip: { x: 0, y: 0, width: 393, height: 852, scale: 3 } });
        const file = `${String(frames.length).padStart(4, '0')}.jpg`;
        fs.writeFileSync(path.join(dir, file), Buffer.from(data, 'base64'));
        frames.push({ file, t: Math.round(t * 1000) / 1000 });
      }
    })();
    await page.waitForTimeout(300);
    // `tap` toca un elemento y apunta dónde y cuándo, en proporción a la pantalla.
    const tap = async (locator, { pause = 250 } = {}) => {
      const box = await locator.boundingBox();
      if (box) taps.push({ t: (Date.now() - start) / 1000, x: (box.x + box.width / 2) / 393, y: (box.y + box.height / 2) / 852 });
      await page.waitForTimeout(pause);
      await locator.click();
    };
    await fn(tap);
    await page.waitForTimeout(400);
    recording = false;
    await recorder;
    await cdp.detach().catch(() => undefined);
    fs.writeFileSync(path.join(dir, 'clip.json'), JSON.stringify({ frames, taps, duration: frames.at(-1)?.t ?? 0 }, null, 1));
    console.log(`✓ clip ${name}: ${frames.length} fotogramas, ${frames.at(-1)?.t.toFixed(1)} s`);
  }

  return { ...phone, still, clip };
}
