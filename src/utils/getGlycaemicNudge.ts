// utils/getGlycaemicNudge.ts

export type MealTotals = {
  gl: number;
  fiber: number;
  protein: number;
};

export type Ingredient = {
  name: string;
};

export type NudgeChoice = {
  category: string;
  key?: string;
};

export function getGlycaemicNudge(
  totals: MealTotals,
  mealType: string,
  ingredients: Ingredient[]
): NudgeChoice {
  const isSnack = mealType.toLowerCase() === 'snack';
  const glThreshold = isSnack ? 12 : 20;
  const fiberThreshold = isSnack ? 4 : 6;
  const proteinThreshold = isSnack ? 10 : 20;

  const fLow = totals.fiber < fiberThreshold;
  const pLow = totals.protein < proteinThreshold;

  const swapTargets = [
    'White Jasmine Rice', 'White Bread', 'Cornflakes Cereal', 'Plain Pancake',
    'Coco Pops Cereal', 'Plain Croissant', 'French Fries from Frozen',
    'Boiled White Potato', 'Sushi Rice', 'Instant White Rice', 'English Muffin',
    'White Pita Bread', 'Doughnut', 'Caramel Flavoured Puffed Rice Cakes or Crackers',
    'Granola', 'Corn Syrup', 'Maple Syrup', 'Strawberry Jam', 'Pineapple',
    'Peach', 'Overripe Banana', 'White Basmati Rice', 'Long Grain White Rice',
    'Milk Chocolate', 'White Chocolate', 'Muffin', 'Rice Cake',
    'Wheat Biscuit Cereal e.g. Weetabix'
  ];

  for (const item of ingredients) {
    if (swapTargets.includes(item.name)) {
      return { category: 'glycaemic_swap', key: item.name };
    }
  }

  if (totals.gl > glThreshold) {
    if (fLow && pLow) return { category: 'glycaemic_fibre_protein' };
    if (fLow) return { category: 'glycaemic_fibre' };
    if (pLow) return { category: 'glycaemic_protein' };
    return { category: 'glycaemic_portion' };
  }

  return { category: 'glycaemic_positive' };
}
