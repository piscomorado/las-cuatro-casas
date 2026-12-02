import { CAZADOR_VAR1_B64, CAZADOR_VAR2_B64, CAZADOR_VAR3_B64 } from '../assets/vfx/cazador_b64';
import { EXPLORADOR_VAR1_B64, EXPLORADOR_VAR2_B64, EXPLORADOR_VAR3_B64 } from '../assets/vfx/explorador_b64';
import { BESTIA_VAR1_B64, BESTIA_VAR2_B64, BESTIA_VAR3_B64 } from '../assets/vfx/bestia_b64';
import { GIGANTE_VAR1_B64, GIGANTE_VAR2_B64, GIGANTE_VAR3_B64 } from '../assets/vfx/gigante_b64';
import { HECHICERO_VAR1_B64, HECHICERO_VAR2_B64, HECHICERO_VAR3_B64 } from '../assets/vfx/hechicero_b64';
import {
  NIGROMANTE_VAR1_B64,
  NIGROMANTE_VAR2_B64,
  NIGROMANTE_VAR3_B64,
  NIGROMANTE_VAR4_B64,
} from '../assets/vfx/nigromante_b64';
import {
  FATALITY_EXPLORADOR_RED_B64,
  FATALITY_EXPLORADOR_BLUE_B64,
  FATALITY_EXPLORADOR_GREEN_B64,
  FATALITY_EXPLORADOR_AMBER_B64,
} from '../assets/vfx/fatality_explorador_b64';
import {
  FATALITY_NIGROMANTE_RED_B64,
  FATALITY_NIGROMANTE_BLUE_B64,
  FATALITY_NIGROMANTE_GREEN_B64,
  FATALITY_NIGROMANTE_AMBER_B64,
} from '../assets/vfx/fatality_nigromante_b64';
import {
  FATALITY_CAZADOR_RED_B64,
  FATALITY_CAZADOR_BLUE_B64,
  FATALITY_CAZADOR_GREEN_B64,
  FATALITY_CAZADOR_AMBER_B64,
} from '../assets/vfx/fatality_cazador_b64';
import {
  FATALITY_BESTIA_RED_B64,
  FATALITY_BESTIA_BLUE_B64,
  FATALITY_BESTIA_GREEN_B64,
  FATALITY_BESTIA_AMBER_B64,
} from '../assets/vfx/fatality_bestia_b64';
import {
  FATALITY_GIGANTE_RED_B64,
  FATALITY_GIGANTE_BLUE_B64,
  FATALITY_GIGANTE_GREEN_B64,
  FATALITY_GIGANTE_AMBER_B64,
} from '../assets/vfx/fatality_gigante_b64';
import {
  FATALITY_HECHICERO_RED_B64,
  FATALITY_HECHICERO_BLUE_B64,
  FATALITY_HECHICERO_GREEN_B64,
  FATALITY_HECHICERO_AMBER_B64,
} from '../assets/vfx/fatality_hechicero_b64';

// Bump this query parameter when spritesheets change layout or artwork
// so mobile browsers never reuse an old cached texture!
export const VFX_GRID_VERSION = 'g6x5v3';

export function versionedSpriteUrl(url: string): string {
  if (!url || url.startsWith('data:')) return url;
  return url.includes('?') ? `${url}&v=${VFX_GRID_VERSION}` : `${url}?v=${VFX_GRID_VERSION}`;
}

interface CacheEntry {
  img: HTMLImageElement;
  loaded: boolean;
  failed: boolean;
  promise: Promise<HTMLImageElement | null>;
}

const spriteCache = new Map<string, CacheEntry>();
let preloadStarted = false;

export function loadSpriteImage(rawUrl: string): Promise<HTMLImageElement | null> {
  const url = versionedSpriteUrl(rawUrl);
  const existing = spriteCache.get(url);
  if (existing) {
    if (existing.loaded) return Promise.resolve(existing.img);
    if (existing.failed) {
      // Allow retry if a previous mobile network request failed
      spriteCache.delete(url);
    } else {
      return existing.promise;
    }
  }

  const img = new Image();
  img.decoding = 'async';

  let resolveFn!: (value: HTMLImageElement | null) => void;
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    resolveFn = resolve;
  });

  const entry: CacheEntry = { img, loaded: false, failed: false, promise };
  spriteCache.set(url, entry);

  img.onload = () => {
    const finish = () => {
      entry.loaded = true;
      resolveFn(img);
    };
    if (typeof img.decode === 'function') {
      img.decode().then(finish).catch(finish);
    } else {
      finish();
    }
  };

  img.onerror = () => {
    entry.failed = true;
    resolveFn(null);
  };

  img.src = url;
  return promise;
}

export function getCachedSpriteImage(rawUrl: string): HTMLImageElement | null {
  const url = versionedSpriteUrl(rawUrl);
  const entry = spriteCache.get(url);
  if (entry && entry.loaded && entry.img.naturalWidth > 0) {
    return entry.img;
  }
  if (!entry) {
    void loadSpriteImage(rawUrl);
  }
  return null;
}

/**
 * Computes exact source rectangle inside either a 6x5 mobile grid (3240x1520)
 * or a legacy 30x1 horizontal strip (16200x304) automatically.
 */
export function getSpriteFrameRect(
  img: HTMLImageElement,
  frameIndex: number,
  frameW = 540,
  frameH = 304
): { sx: number; sy: number; sw: number; sh: number } {
  const cols = Math.max(1, Math.round(img.naturalWidth / frameW));
  const safeIdx = Math.max(0, frameIndex);
  const col = safeIdx % cols;
  const row = Math.floor(safeIdx / cols);
  return {
    sx: col * frameW,
    sy: row * frameH,
    sw: frameW,
    sh: frameH,
  };
}

const WAVE_1_SPRITES = [
  CAZADOR_VAR1_B64,
  EXPLORADOR_VAR1_B64,
  BESTIA_VAR1_B64,
  GIGANTE_VAR1_B64,
  HECHICERO_VAR1_B64,
  NIGROMANTE_VAR1_B64,
  FATALITY_EXPLORADOR_RED_B64,
  FATALITY_EXPLORADOR_BLUE_B64,
  FATALITY_EXPLORADOR_GREEN_B64,
  FATALITY_EXPLORADOR_AMBER_B64,
  FATALITY_NIGROMANTE_RED_B64,
  FATALITY_NIGROMANTE_BLUE_B64,
  FATALITY_NIGROMANTE_GREEN_B64,
  FATALITY_NIGROMANTE_AMBER_B64,
  FATALITY_CAZADOR_RED_B64,
  FATALITY_CAZADOR_BLUE_B64,
  FATALITY_CAZADOR_GREEN_B64,
  FATALITY_CAZADOR_AMBER_B64,
  FATALITY_BESTIA_RED_B64,
  FATALITY_BESTIA_BLUE_B64,
  FATALITY_BESTIA_GREEN_B64,
  FATALITY_BESTIA_AMBER_B64,
  FATALITY_GIGANTE_RED_B64,
  FATALITY_GIGANTE_BLUE_B64,
  FATALITY_GIGANTE_GREEN_B64,
  FATALITY_GIGANTE_AMBER_B64,
  FATALITY_HECHICERO_RED_B64,
  FATALITY_HECHICERO_BLUE_B64,
  FATALITY_HECHICERO_GREEN_B64,
  FATALITY_HECHICERO_AMBER_B64,
];

const WAVE_2_SPRITES = [
  CAZADOR_VAR2_B64,
  CAZADOR_VAR3_B64,
  EXPLORADOR_VAR2_B64,
  EXPLORADOR_VAR3_B64,
  BESTIA_VAR2_B64,
  BESTIA_VAR3_B64,
  GIGANTE_VAR2_B64,
  GIGANTE_VAR3_B64,
  HECHICERO_VAR2_B64,
  HECHICERO_VAR3_B64,
  NIGROMANTE_VAR2_B64,
  NIGROMANTE_VAR3_B64,
  NIGROMANTE_VAR4_B64,
  '/assets/victory_red.webp?v=chroma1',
  '/assets/victory_blue.webp?v=chroma1',
  '/assets/victory_green.webp?v=chroma1',
  '/assets/victory_amber.webp?v=chroma1',
  '/assets/defeat_red.webp?v=chroma1',
  '/assets/defeat_blue.webp?v=chroma1',
  '/assets/defeat_green.webp?v=chroma1',
  '/assets/defeat_amber.webp?v=chroma1',
];

async function preloadBatch(urls: string[], concurrency: number): Promise<void> {
  let idx = 0;
  const worker = async () => {
    while (idx < urls.length) {
      const url = urls[idx++];
      await loadSpriteImage(url);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, worker));
}

/**
 * Starts prioritized background preloading of all 6x5 mobile spritesheets.
 * Safe to call multiple times (runs once).
 */
export function startVfxPreloading(): void {
  if (preloadStarted || typeof window === 'undefined') return;
  preloadStarted = true;

  void (async () => {
    await preloadBatch(WAVE_1_SPRITES, 4);
    await preloadBatch(WAVE_2_SPRITES, 2);
  })();
}
