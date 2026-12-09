import { BottleSize } from '../types';

export const BOTTLE_VOLUME_LITRES: Record<BottleSize, number> = {
  '250 ml': 0.25,
  '500 ml': 0.5,
  '1 litre': 1,
  '2 litres': 2,
  '5 litres': 5,
};

export function calculateBottlePrice(pricePerLitre: number, size: BottleSize): number {
  return Math.round(pricePerLitre * BOTTLE_VOLUME_LITRES[size] * 100) / 100;
}

export function getBottleVolumeLitres(size: BottleSize): number {
  return BOTTLE_VOLUME_LITRES[size];
}
