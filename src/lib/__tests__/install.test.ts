import { describe, expect, it } from 'vitest';
import { installContext } from '../install';

const UA = {
  iosSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  iosChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/124.0 Mobile/15E148 Safari/604.1',
  iosInstagram: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 330.0',
  androidChrome: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',
  androidSamsung: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36',
  winEdge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 Edg/124.0',
  macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
};

describe('dónde se abre la app', () => {
  const withUa = (ua: string) => {
    Object.defineProperty(navigator, 'userAgent', { value: ua, configurable: true });
    Object.defineProperty(navigator, 'maxTouchPoints', { value: /iPhone/.test(ua) ? 5 : 0, configurable: true });
    return installContext(ua);
  };

  it('distingue Safari, otros navegadores y apps de iPhone', () => {
    expect(withUa(UA.iosSafari)).toEqual({ kind: 'ios-safari' });
    expect(withUa(UA.iosChrome)).toEqual({ kind: 'ios-browser', browser: 'Chrome' });
    expect(withUa(UA.iosInstagram)).toEqual({ kind: 'ios-inapp', app: 'Instagram' });
  });

  it('en Android nunca da el camino de Safari', () => {
    expect(withUa(UA.androidChrome)).toEqual({ kind: 'android', browser: 'Chrome' });
    expect(withUa(UA.androidSamsung)).toEqual({ kind: 'android', browser: 'Samsung Internet' });
  });

  it('en el ordenador invita a abrirla en el móvil', () => {
    expect(withUa(UA.winEdge)).toEqual({ kind: 'desktop', browser: 'Edge' });
    expect(withUa(UA.macSafari)).toEqual({ kind: 'desktop', browser: 'Safari' });
  });
});
