export type Portion = {
  label: string;
  grams: number;
  yieldMultiplier?: number; // Optional for cooked/raw conversions
};

export const portionTypes: Portion[] = [
  { label: 'g', grams: 1 },
  { label: 'cup', grams: 240 },
  { label: 'medium', grams: 150 },
  { label: 'tbsp', grams: 15 },
  { label: 'tsp', grams: 5 },
  // Example: cooked rice shrinks, so yield multiplier applies
  { label: 'cooked rice (1 cup)', grams: 240, yieldMultiplier: 0.7 },
];

