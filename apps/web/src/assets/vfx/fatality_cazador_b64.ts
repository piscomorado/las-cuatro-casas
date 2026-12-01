import { House } from '@lcch/engine';

export const FATALITY_CAZADOR_AMBER_B64 = "/vfx/fatality_cazador_amber_b64.webp";
export const FATALITY_CAZADOR_BLUE_B64 = "/vfx/fatality_cazador_blue_b64.webp";
export const FATALITY_CAZADOR_GREEN_B64 = "/vfx/fatality_cazador_green_b64.webp";
export const FATALITY_CAZADOR_RED_B64 = "/vfx/fatality_cazador_red_b64.webp";

export function getCazadorFatality(targetHouse?: House): string {
  switch (targetHouse) {
    case 'blue':
      return FATALITY_CAZADOR_BLUE_B64;
    case 'green':
      return FATALITY_CAZADOR_GREEN_B64;
    case 'amber':
      return FATALITY_CAZADOR_AMBER_B64;
    case 'red':
    default:
      return FATALITY_CAZADOR_RED_B64;
  }
}
