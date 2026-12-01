import { House } from '@lcch/engine';

export const FATALITY_BESTIA_AMBER_B64 = "/vfx/fatality_bestia_amber_b64.webp";
export const FATALITY_BESTIA_BLUE_B64 = "/vfx/fatality_bestia_blue_b64.webp";
export const FATALITY_BESTIA_GREEN_B64 = "/vfx/fatality_bestia_green_b64.webp";
export const FATALITY_BESTIA_RED_B64 = "/vfx/fatality_bestia_red_b64.webp";

export function getBestiaFatality(targetHouse?: House): string {
  switch (targetHouse) {
    case 'blue':
      return FATALITY_BESTIA_BLUE_B64;
    case 'green':
      return FATALITY_BESTIA_GREEN_B64;
    case 'amber':
      return FATALITY_BESTIA_AMBER_B64;
    case 'red':
    default:
      return FATALITY_BESTIA_RED_B64;
  }
}
