export const BOTTLE_SIZES = ['250 ml', '500 ml', '1 litre', '2 litres', '5 litres'] as const;

export type BottleSize = (typeof BOTTLE_SIZES)[number];

export const BOTTLE_VOLUME_LITRES: Record<BottleSize, number> = {
  '250 ml': 0.25,
  '500 ml': 0.5,
  '1 litre': 1,
  '2 litres': 2,
  '5 litres': 5,
};

export function isValidBottleSize(size: string): size is BottleSize {
  return size in BOTTLE_VOLUME_LITRES;
}

export function getBottleVolumeLitres(size: BottleSize): number {
  return BOTTLE_VOLUME_LITRES[size];
}

export function calculateBottlePrice(pricePerLitre: number, size: BottleSize): number {
  const volume = BOTTLE_VOLUME_LITRES[size];
  return Math.round(pricePerLitre * volume * 100) / 100;
}

export function calculateAllBottlePrices(
  pricePerLitre: number,
  sizes: BottleSize[] = [...BOTTLE_SIZES]
): Array<{ size: BottleSize; volumeLitres: number; price: number }> {
  return sizes.map((size) => ({
    size,
    volumeLitres: BOTTLE_VOLUME_LITRES[size],
    price: calculateBottlePrice(pricePerLitre, size),
  }));
}
