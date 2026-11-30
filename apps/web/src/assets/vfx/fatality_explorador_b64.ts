import { House } from '@lcch/engine';

export const FATALITY_EXPLORADOR_AMBER_B64 = "/vfx/fatality_explorador_amber_b64.webp";
export const FATALITY_EXPLORADOR_BLUE_B64 = "/vfx/fatality_explorador_blue_b64.webp";
export const FATALITY_EXPLORADOR_GREEN_B64 = "/vfx/fatality_explorador_green_b64.webp";
export const FATALITY_EXPLORADOR_RED_B64 = "/vfx/fatality_explorador_red_b64.webp";

export function getExploradorFatality(targetHouse?: House): string {
  switch (targetHouse) {
    case 'blue':
      return FATALITY_EXPLORADOR_BLUE_B64;
    case 'green':
      return FATALITY_EXPLORADOR_GREEN_B64;
    case 'amber':
      return FATALITY_EXPLORADOR_AMBER_B64;
    case 'red':
    default:
      return FATALITY_EXPLORADOR_RED_B64;
  }
}
