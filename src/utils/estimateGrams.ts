import { portionTypes } from '../constants/portions';

export function estimateGrams(
  amount: number,
  portionLabel: string,
  food: any
): number {
  if (!amount || isNaN(amount)) return 0;

  const portionName = portionLabel.toLowerCase().trim();
  const foodPortions = food?.portion_options || [];

  // 1. Look in food-specific options first
  const foodOption = foodPortions.find(
    (p) => p.label?.toLowerCase() === portionName
  );

  if (foodOption && foodOption.grams) {
    return amount * foodOption.grams;
  }

  // 2. Fallback to default portionTypes
  const defaultOption = portionTypes.find(
    (p) => p.label.toLowerCase() === portionName
  );

  if (defaultOption && defaultOption.grams) {
    const rawGrams = amount * defaultOption.grams;
    return defaultOption.yieldMultiplier
      ? rawGrams * defaultOption.yieldMultiplier
      : rawGrams;
  }

  return 0;
}
