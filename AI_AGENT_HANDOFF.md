# Savage Gods (`las-cuatro-casas`) — Guía de Traspaso para Agentes de IA

> **Propósito de este documento:** Permitir que cualquier otro agente de IA entienda de inmediato la arquitectura, reglas del juego, sistema visual/VFX, tutorial interactivo, decisiones de diseño del creador, flujo de despliegue y errores ya resueltos para hacerse cargo del proyecto sin fricción.

---

## 1. Identidad del Proyecto y Entorno

- **Nombre comercial:** **Savage Gods** — *"Juego de estrategia Monumental"* (estudio: **AMA Studios**).
- **Nombre técnico del monorepo:** `las-cuatro-casas` (`pnpm@9.0.0`, `Node >= 20`, `Turborepo`, `TypeScript 5.5`).
- **Ruta local:** `C:\Users\pisco\.gemini\antigravity\scratch\las-cuatro-casas`
- **Repositorio Git:** `https://github.com/piscomorado/las-cuatro-casas.git` (rama principal: `main`).
- **Producción (Vercel — auto-deploy en ~25–30 s tras `git push origin main`):**
  `https://web-rho-khaki-68.vercel.app/`
- **Idioma de comunicación con el usuario y UI del juego:** **Español**.

---

## 2. Reglas Oficiales del Juego y Terminología Obligatoria

> **REGLA DE TERMINOLOGÍA:** Usar SIEMPRE **"Territorio"** y **"Un Solo Territorio"**. **NUNCA** usar la palabra *"colmena"*.

### Mecánica Base (2 a 4 Jugadores / Casas: Roja, Azul, Verde, Ámbar)
1. **Sin tablero fijo:** El mapa hexagonal nace con la primera ficha y crece dinámicamente.
2. **Apertura (3 fichas por Casa):** Antes de mover, cada Casa coloca 3 fichas siempre conectadas al territorio. El **Soberano (`SO`)** puede entrar 1.º, 2.º o 3.º dentro de estas 3 fichas, pero **NUNCA pegado a otro Soberano**.
3. **Un Solo Territorio (Regla Sagrada):** Todas las fichas en el tablero deben permanecer conectadas en un único grupo continuo. Está **prohibido** mover una ficha "puente" si al salir parte el tablero en dos islas.
4. **Paso físico (Libertad de movimiento):** Las fichas deslizantes (y el intercambio del Nigromante) requieren espacio físico para pasar entre flancos; no pueden colarse por huecos cerrados por dos fichas adyacentes.
5. **Muerte del Soberano (`6/6`) y Casa Caída:** Cuando los **6 lados** de un Soberano quedan ocupados (sin importar si son enemigos, aliados o ruinas), el Soberano muere al instante y su Casa queda eliminada.
6. **Las Ruinas:** Las fichas de una Casa eliminada **no desaparecen**; se petrifican en **Ruinas grises inmóviles**. Las Ruinas nunca se mueven, pero mantienen unido el territorio y cuentan para encerrar `6/6` a otros Soberanos. Las fichas vivas **sí** pueden rodearlas, abandonarlas, saltar por encima de ellas o escalarlas.

### Los 7 Guerreros por Casa (13 fichas totales)
| Código | Nombre | Cant. | Regla de Movimiento |
| :--- | :--- | :---: | :--- |
| `SO` | **Soberano** | ×1 | Desliza 1 paso libre (paso físico). Si lo rodean `6/6`, muere. |
| `EX` | **Explorador** | ×3 | Desliza cualquier distancia por el borde libre del territorio. No trepa. |
| `CZ` | **Cazador** | ×3 | Línea recta hasta 4 pasos; salta fichas de altura 1 (una pila de altura 2+ lo frena). |
| `BS` | **Bestia** | ×2 | Salta en línea recta sobre toda una fila continua de fichas al 1.er hueco vacío. Nunca camina 1 paso al vacío. |
| `GI` | **Gigante** | ×2 | Avanza 1 paso o escala encima de cualquier ficha/pila (altura 2+), inmovilizando por completo a la ficha inferior. |
| `HE` | **Hechicero** | ×1 | En el suelo copia por 1 turno el movimiento de cualquier ficha superior adyacente (viva o ruina), **nunca `NI`**. |
| `NI` | **Nigromante** | ×1 | Desliza 1 paso, **cambia su lugar con otra ficha que esté tocando respetando el paso físico para que ambas quepan por los hexágonos libremente**, o destierra a reserva una ficha enemiga sola. |

> **Diseño oficial del Nigromante (`NI`):** Guerrero marcial musculoso con máscara Oni roja con cuernos, kimono negro con obi blanco, brazo derecho de tentáculo de pulpo púrpura y espejo de obsidiana en la mano izquierda (`apps/web/public/assets/tutorial/hero_ni.webp`).

---

## 3. Arquitectura del Monorepo

```text
las-cuatro-casas/
├── packages/
│   ├── engine/               # Motor de reglas puras (validación, turnos, conectividad, IA, simulación)
│   └── shared/               # Tipos compartidos y contratos cliente/servidor
├── apps/
│   ├── web/                  # Frontend principal (React + TypeScript + Vite + Tailwind)
│   ├── api/                  # Backend / sincronización online
│   └── bot/                  # Integración bot
├── savage-gods-box/          # Empaque / arte físico de caja
├── docs/                     # Documentación auxiliar
└── dist/                     # Copia de salida de build web para despliegue
```

### Archivos Clave en `apps/web/src/`
- **`App.tsx`**: Orquestador principal del juego, pantalla de inicio, HUD, menú desplegable (`Menú ▼`), modal vertical `¡COMIENZA LA BATALLA!`, disparo automático del tutorial la primera vez (`localStorage`: `sg_oracle_tutorial_seen`).
- **`components/HexBoard.tsx` & `BoardHex.tsx`**: Tablero hexagonal interactivo con trayectorias punteadas animadas (cometa + punta de flecha) y deslizamiento seguro en móvil.
- **`components/PieceIcon.tsx`**: Exporta `PieceIcon` (HTML `<img>`) y `SvgPieceIcon` (SVG `<image>`).
  - **CUIDADO CON `SvgPieceIcon`:** Por defecto tiene `x = -20, y = -20`. Al usarlo dentro de un `<svg>`, pasa `x={p.x - size/2} y={p.y - size/2}` directamente y **NO** lo envuelvas además en un `<g transform="translate(...)">` o quedará doblemente desplazado.
- **`components/CanvasClashVfxLayer.tsx` & `utils/vfxSpriteCache.ts`**: Motor de efectos visuales y Fatalities en `<canvas>` con DPR hasta `3×` Retina, `imageSmoothingQuality = 'high'`, sin `shadowBlur` borroso, opacidad de partículas `0.70`, clamping móvil (`fitMobileVfxBox`, máx. `94%` de ancho), prioridad de carga en móvil y regla estricta de **no mostrar popup de combate en `PlacePiece` salvo Fatality `6/6`**.
- **`components/OracleTutorialModal.tsx`**: Tutorial interactivo a pantalla completa narrado por **El Oráculo de las Ruinas** (ver Sección 4).
- **`components/ComicStartScreen.tsx`**: Pantalla de inicio estilo cómic dark-fantasy con selección de Casa, acceso directo a `✨ Cómo Jugar` y `📖 Manual`.
- **`components/ManualModal.tsx`**: Visor/enlace al manual oficial PDF (`Savage_Gods_Manual_Comic_AMA.pdf`).
- **`components/OnlineLobbyModal.tsx` & `utils/onlineMultiplayer.ts`**: Salas y partidas multijugador online.
- **`components/DefeatOverlay.tsx` & `FinalVictoryOverlay.tsx`**: Pantallas de derrota y victoria por Casa.

---

## 4. Sistemas Clave Implementados (Estado Actual)

### A. Catálogo de VFX y Fatalities (`24 / 24` Completo)
- Todas las animaciones de ataque regular y las **24 Fatalities** (`6 guerreros × 4 Casas`: `bestia`, `cazador`, `explorador`, `gigante`, `hechicero`, `nigromante` × `amber`, `blue`, `green`, `red`) están completas en `apps/web/public/vfx/` como spritesheets HD `6×5` WebP.
- Sus descriptores están en `apps/web/src/assets/vfx/*_b64.ts`.
- Existe una página de laboratorio para previsualizar Fatalities en `apps/web/public/fatality_preview.html`.

### B. Tutorial Interactivo: *El Oráculo de las Ruinas* (`OracleTutorialModal.tsx`)
- **Formato:** Pantalla completa (`fixed inset-0 z-[70]`), **SIN caja modal**.
- **Estructura (8 pasos en orden estricto):**
  1. **La Apertura (3 fichas):** Tablero 100% conectado y legal con `SÍ SO ✓` vs `NO SO ✕`.
  2. **Un Solo Territorio:** Ficha puente bloqueada (`🔒 NO`) vs movimiento legal en el borde (`✓`).
  3. **Movimiento 1/3 — Deslizamiento por el Borde:** Borde libre (`✓`) vs hueco físico cerrado (`CERRADO ✕`).
  4. **Movimiento 2/3 — Salto REAL en Línea Recta:** La Bestia salta sobre 3 fichas continuas hacia un hueco vacío enmarcado (`VACÍO ✓`) vs paso corto inválido al vacío (`✕`).
  5. **Movimiento 3/3 — Escalada por Encima:** Gigante sube a altura 2 (`🔒 2`) congelando al Soberano inferior.
  6. **La Casa Caída — Muerte del Soberano (`6/6`):** 5 lados ocupados + 6.º hueco libre (`6/6`) con el Cazador entrando limpiamente a cerrarlo.
  7. **Las Ruinas:** *"El Soberano ha sido derrotado y ahora quedan sus Ruinas, las cuales quedan inmóviles en el tablero..."* + demostración de fichas vivas rodeando y saltando sobre Ruinas.
  8. **Tabla de Movimientos · Los 7 Guerreros (siempre al final):** Interactiva con retratos (`hero_{so,ex,cz,bs,gi,he,ni}.webp`) visibles en móvil y escritorio + enlace `📖 PDF` + botón `⚔️ ¡A la Batalla!`.
- **Personaje animado monumental (`<video>`):**
  - 4 bucles HD **`540×720` (`crf 23`, 20 fps, fondo `#000000` puro)** en `apps/web/public/assets/tutorial/`:
    - `oracle_guide.mp4` (Ping-Pong) → Pasos 1 y 8.
    - `oracle_warning.mp4` (Crossfade 0.85 s) → Pasos 2 y 6.
    - `oracle_move.mp4` (Ping-Pong) → Pasos 3, 4 y 5.
    - `oracle_ruins.mp4` (Crossfade 0.85 s) → Paso 7.
  - Posicionada como figura de fondo a la izquierda (`fixed bottom-0 z-10`, mirando a la derecha), con altura `50vh` en móvil (`~422 px`) y hasta `82vh` en escritorio (`~656 px`).
  - Fusión sin caja: `mix-blend-mode: lighten` + `mask-image: radial-gradient(ellipse 48% 54% at 50% 48%, black 52%, transparent 96%)`. **NO agregar `drop-shadow` ni halos brillantes detrás del `<video>`** (generan un rectángulo luminoso visible).

### C. Manual Oficial en PDF y Open Graph
- **Manual PDF:** `apps/web/public/Savage_Gods_Manual_Comic_AMA.pdf` (~6.6 MB, 8 páginas estilo cómic dark-fantasy US Letter con QR a producción).
- **WhatsApp / Social OG Card:** `apps/web/public/og-savage-gods.jpg` (`1200×630`, 4 Soberanos) configurada en `apps/web/index.html`.
- **Sello animado de batalla:** `apps/web/public/assets/battle_seal_animated.webp` en el modal vertical `¡COMIENZA LA BATALLA!`.

---

## 5. Comandos de Desarrollo, Build y Despliegue (Windows PowerShell 5.1)

> **Nota de entorno:** En Windows PowerShell 5.1 usar `;` en lugar de `&&` y revisar `$LASTEXITCODE`.

```powershell
# 1. Typecheck estricto de la web
Set-Location 'C:\Users\pisco\.gemini\antigravity\scratch\las-cuatro-casas\apps\web'
pnpm exec tsc --noEmit --noUnusedLocals --noUnusedParameters

# 2. Build de producción (compila TS, Vite y copia dist a ../../dist)
pnpm run build

# 3. Build completo del monorepo (si tocas packages/engine o packages/shared)
Set-Location 'C:\Users\pisco\.gemini\antigravity\scratch\las-cuatro-casas'
pnpm run build

# 4. Tests del motor / workspace
pnpm test

# 5. Despliegue a producción (Vercel despliega automático desde origin main)
git add <archivos>
git commit -m "tipo(alcance): descripcion clara"
git push origin main
```

### Checklist de QA Obligatorio tras Desplegar
1. Esperar ~25–30 s a que Vercel publique `main`.
2. Probar en **móvil (`390×844`)** y **escritorio (`1280×800`)** usando un query param cache-buster (ej. `https://web-rho-khaki-68.vercel.app/?v=test1`).
3. Confirmar **0 errores de consola**, **0 peticiones HTTP fallidas (`>= 400`)** y **0 desbordamiento horizontal**.
4. Inspeccionar capturas visualmente antes de dar una tarea visual por terminada.

---

## 6. Preferencias del Usuario y Cosas que NO Se Deben Repetir

1. **NO re-introducir** la guía flotante de llama (`PrimordialFlameGuide`, ya eliminada) ni envolver el tutorial en una caja/modal tradicional.
2. **NO mencionar colores de piezas** en los textos del tutorial (decir *"el Explorador"*, *"la Bestia"*, *"el Gigante"*, *"el Soberano"*, nunca *"el Explorador rojo"* o *"la Bestia verde"*).
3. **NO incluir** secciones de "Asedio 4/6–5/6" ni "Clímax Fatality" dentro del tutorial: explicar de forma limpia la muerte del Soberano (`6/6`) y dar fuerte énfasis a las **Ruinas**.
4. **Diagramas 100% legales:** Cada ejemplo visual del tablero debe cumplir estrictamente *Un Solo Territorio*, separación entre Soberanos y geometría axial exacta (ej. la Bestia siempre saltando sobre fichas ocupadas hacia un hueco vacío visible).
5. **Archivos pesados en Git:** Si se regenera el PDF o nuevos videos, mantener el tamaño optimizado (evitar archivos >10 MB que causen `HTTP 408` en `git push`; si es necesario, usar `git -c http.postBuffer=524288000 -c http.version=HTTP/1.1 push origin main`).
6. **Último commit verificado en producción:** `c5ac241` (*monumental HD 540×720 responsive background Oracle*).
