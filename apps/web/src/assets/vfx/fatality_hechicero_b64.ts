import { House } from '@lcch/engine';

export const FATALITY_HECHICERO_AMBER_B64 = "/vfx/fatality_hechicero_amber_b64.webp";
export const FATALITY_HECHICERO_BLUE_B64 = "/vfx/fatality_hechicero_blue_b64.webp";
export const FATALITY_HECHICERO_GREEN_B64 = "/vfx/fatality_hechicero_green_b64.webp";
export const FATALITY_HECHICERO_RED_B64 = "/vfx/fatality_hechicero_red_b64.webp";

export function getHechiceroFatality(targetHouse?: House): string {
  switch (targetHouse) {
    case 'blue':
      return FATALITY_HECHICERO_BLUE_B64;
    case 'green':
      return FATALITY_HECHICERO_GREEN_B64;
    case 'amber':
      return FATALITY_HECHICERO_AMBER_B64;
    case 'red':
    default:
      return FATALITY_HECHICERO_RED_B64;
  }
}
