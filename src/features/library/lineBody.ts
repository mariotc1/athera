import type { CSSProperties } from 'react';

/**
 * La figura anatómica en estilo de línea, como las ilustraciones de técnica: sin relleno y con el
 * contorno del color del texto. Se aplica sobre el contenedor (variables que lee `BodyMap`).
 */
export const LINE_BODY = { '--body-base': 'transparent', '--body-stroke': 'color-mix(in srgb, currentColor 75%, transparent)' } as CSSProperties;
