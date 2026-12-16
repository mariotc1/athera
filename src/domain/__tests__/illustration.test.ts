import { describe, expect, it } from 'vitest';
import { illustrationFrames } from '../illustration';

describe('illustrationFrames', () => {
  it('devuelve las dos posturas de una referencia válida', () => {
    expect(illustrationFrames('ek:0042')).toEqual(['/ill/0042-1.svg', '/ill/0042-2.svg']);
    expect(illustrationFrames('ekr:0047')).toEqual(['/ill/0047-1.png', '/ill/0047-2.png']);
    expect(illustrationFrames('ekr1:running')).toEqual(['/ill/running-1.png', '/ill/running-1.png']);
  });

  it('ignora referencias desconocidas o mal formadas', () => {
    for (const ref of [undefined, null, '', 'ek:42', 'https://example.com/a.png', 'ek:0042/../x', 'ekr:../x', 'ekr1:A B']) expect(illustrationFrames(ref)).toBeNull();
  });
});
