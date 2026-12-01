import { House } from '@lcch/engine';

export const FATALITY_GIGANTE_AMBER_B64 = "/vfx/fatality_gigante_amber_b64.webp";
export const FATALITY_GIGANTE_BLUE_B64 = "/vfx/fatality_gigante_blue_b64.webp";
export const FATALITY_GIGANTE_GREEN_B64 = "/vfx/fatality_gigante_green_b64.webp";
export const FATALITY_GIGANTE_RED_B64 = "/vfx/fatality_gigante_red_b64.webp";

export function getGiganteFatality(targetHouse?: House): string {
  switch (targetHouse) {
    case 'blue':
      return FATALITY_GIGANTE_BLUE_B64;
    case 'green':
      return FATALITY_GIGANTE_GREEN_B64;
    case 'amber':
      return FATALITY_GIGANTE_AMBER_B64;
    case 'red':
    default:
      return FATALITY_GIGANTE_RED_B64;
  }
}
