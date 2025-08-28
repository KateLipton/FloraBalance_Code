import { Portion } from '../constants/portions';

export type Food = {
  id: string;
  name: string;
  gi: number;
  carbs_per_100g: number;
  protein_per_100g: number;
  fiber_per_100g: number;
};

export type IngredientEntry = {
  foodId: string;
  name: string;
  amount: number;
  portion: Portion;
  food: Food;
};

export function compute(entry: IngredientEntry) {
  const rawGrams = entry.amount * entry.portion.grams;
  const grams = rawGrams * (entry.portion.yieldMultiplier ?? 1);

  const { food } = entry;

  const carbs = (food.carbs_per_100g * grams) / 100;
  const protein = (food.protein_per_100g * grams) / 100;
  const fiber = (food.fiber_per_100g * grams) / 100;
  const gl = (food.gi * carbs) / 100;

  return {
    grams,
    carbs,
    protein,
    fiber,
    gl,
  };
}
