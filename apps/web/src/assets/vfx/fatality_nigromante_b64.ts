import { House } from '@lcch/engine';

export const FATALITY_NIGROMANTE_AMBER_B64 = "/vfx/fatality_nigromante_amber_b64.webp";
export const FATALITY_NIGROMANTE_BLUE_B64 = "/vfx/fatality_nigromante_blue_b64.webp";
export const FATALITY_NIGROMANTE_GREEN_B64 = "/vfx/fatality_nigromante_green_b64.webp";
export const FATALITY_NIGROMANTE_RED_B64 = "/vfx/fatality_nigromante_red_b64.webp";

export function getNigromanteFatality(targetHouse?: House): string {
  switch (targetHouse) {
    case 'blue':
      return FATALITY_NIGROMANTE_BLUE_B64;
    case 'green':
      return FATALITY_NIGROMANTE_GREEN_B64;
    case 'amber':
      return FATALITY_NIGROMANTE_AMBER_B64;
    case 'red':
    default:
      return FATALITY_NIGROMANTE_RED_B64;
  }
}
