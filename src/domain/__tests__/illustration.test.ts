import { describe, expect, it } from 'vitest';
import { illustrationFrames } from '../illustration';

describe('illustrationFrames', () => {
  it('devuelve las dos posturas de una referencia válida', () => {
    expect(illustrationFrames('ek:0042')).toEqual(['/ill/0042-1.svg', '/ill/0042-2.svg']);
  });

  it('ignora referencias desconocidas o mal formadas', () => {
    for (const ref of [undefined, null, '', 'ek:42', 'https://example.com/a.png', 'ek:0042/../x']) expect(illustrationFrames(ref)).toBeNull();
  });
});
