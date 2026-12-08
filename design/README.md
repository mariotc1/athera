# ATHÉRA · Entrega de diseño UI/UX

Rediseño visual completo de ATHÉRA con estética **epic dark**, acento volt y flujos simplificados. La lógica de dominio, el almacenamiento local y los servicios no se han tocado: solo cambia la capa de interfaz.

## Contenido

```
design/
├── board.html                 Tablero navegable con todas las pantallas y flujos
├── screens.json               Manifest: id, título, flujo y descripción de cada pantalla
├── screens/                   Capturas 393×852 @2x (786×1704), una por pantalla
├── screens-full/              Capturas completas de página (para documentación)
├── screens-figma/             Copias optimizadas para el plugin de Figma
├── build-board.mjs            Genera board.html a partir de screens.json
└── figma-plugin/              Plugin local que reconstruye el archivo en Figma
```

## Ver el tablero

Abre `design/board.html` en cualquier navegador. Es autónomo y no necesita servidor ni conexión.

Incluye:

- Portada y sistema de tokens.
- 64 pantallas reales organizadas en 7 flujos: Primeros pasos, Día a día, Entrenar, Biblioteca, Progreso, Perfil y Asistente.
- Pasos de cada flujo, títulos y notas de uso.
- Instrucciones de importación a Figma.

## Abrir en Figma

No había acceso directo a una cuenta de Figma desde este entorno, así que la entrega es un plugin local. No sube nada a ningún servidor: lee tus archivos locales y construye el documento en tu cuenta.

1. Abre **Figma Desktop**.
2. Ve a `Plugins → Development → Import plugin from manifest…`.
3. Selecciona `design/figma-plugin/manifest.json`.
4. Ejecuta **ATHÉRA Screens Importer**.
5. Carga `design/screens.json` y la carpeta `design/screens-figma`.
6. Pulsa **Crear frames en Figma**.

El plugin crea:

- Portada editorial.
- Sistema de diseño con tokens de color y muestras tipográficas.
- Una sección por flujo, con una fila de pantallas y sus notas.

## Regenerar el tablero y el plugin de Figma

```bash
npm run build && npx vite preview --port 4174   # en otra terminal
node design/capture-onboarding.mjs              # recaptura «Primeros pasos» y actualiza screens.json
node design/capture-home.mjs                    # inicio y registro a posteriori («Día a día»)
node design/capture-plan.mjs                    # plan («Día a día»)
node design/capture-progress.mjs                # progreso
node design/capture-coach.mjs                   # coach («Progreso»)
node design/capture-profile.mjs                 # perfil
node design/build-board.mjs                     # tablero HTML
node design/build-figma-auto.mjs                # figma-plugin-auto/code.js con todas las pantallas embebidas
```

Para importar en Figma sin seleccionar archivos: `Plugins → Development → Import plugin from manifest…` →
`design/figma-plugin-auto/manifest.json` y ejecutar **ATHÉRA Screens (Auto Import)**.

## Primeros pasos (onboarding v2)

Objetivo: que en menos de un minuto el usuario entienda el valor y haya apuntado su primera serie.

1. **Bienvenida** con Atlas, la mascota coach, y la promesa «Entrena con propósito».
2. **Tres slides de valor** (deslizables, con «Saltar»): cada una parte de un dolor real del gimnasio
   y muestra la pieza de la app que lo resuelve.
3. **Cuatro preguntas conversacionales**, una por pantalla: nombre y unidades, objetivos,
   experiencia (avanza sola) y semana ideal (días + duración). Todo prellena el asistente.
4. **Pruébalo**: simulación interactiva de apuntar una serie (no guarda datos).
5. **Todo listo**: una acción principal (crear mi plan) y dos alternativas discretas.
6. **Recorrido guiado** sobre el inicio real: foco + Atlas explicando Hoy, Plan, Progreso y Coach.

Las capturas se obtuvieron con Playwright usando emulación de **iPhone 14 Pro** (393×852, 2x), locale `es-ES`, modo oscuro y datos de ejemplo en el perfil local.

## Cambios visuales destacados

- Paleta oscura profunda (`#080A09`) con superficies elevadas y acento volt (`#C6F06A`).
- Contraste de texto terciario ajustado a WCAG AA sobre fondo y superficies.
- Selector de ejercicios: el botón de confirmar ya no se corta junto a “Nuevo”.
- Filtros de biblioteca: scroll horizontal con degradado, sin fila cortada.
- Chips de medidas y editor de sesión: envuelven en varias líneas en pantallas estrechas.
- Cabecera de entrenamiento: nombre completo y tiempo integrados en la fila de progreso.
- Enlaces táctiles ampliados y objetivos de toque más cómodos.
