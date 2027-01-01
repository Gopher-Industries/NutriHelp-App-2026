/**
 * Carbohydrate classification for recipes (FE-12).
 *
 * Limits confirmed by Ruiyuan Fan (AI & Backend co-lead), 18 Dec 2026,
 * based on the Australian NDSS carbohydrate guidelines:
 * - only lunch and dinner recipes are classified for now
 * - carbs are measured per serving
 * - sugar and fibre are not used for classification
 * - if carb or serving data is missing, the recipe stays unclassified
 *
 * These are preliminary nutrition labels, not clinical recommendations.
 * Keep the limits here so every screen (recipes, T2D dashboard) uses the same values.
 */

export const CARB_LIMITS = Object.freeze({
  lowerMax: 30, // 30 g or less per serving
  moderateMax: 60, // over 30 g up to 60 g per serving; above this is higher
});

export const CLASSIFIED_MEAL_TYPES = Object.freeze(["lunch", "dinner"]);

export const CARB_LEVELS = Object.freeze({
  lower: "lower",
  moderate: "moderate",
  higher: "higher",
});

export const CARB_LABELS = Object.freeze({
  lower: "Lower carbohydrate option",
  moderate: "Moderate carbohydrate option",
  higher: "Higher carbohydrate option",
});

export const UNCLASSIFIED_REASONS = Object.freeze({
  mealType: "meal_type_not_classified",
  missingCarbs: "missing_carbs",
  missingServings: "missing_servings",
});

/** Turns 45, "45", "45 g" or "45.5g" into a number. Anything else returns null. */
export function parseGrams(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  if (typeof value !== "string") {
    return null;
  }
  const match = value.trim().match(/^(\d+(?:\.\d+)?)\s*(g|grams?)?$/i);
  return match ? Number(match[1]) : null;
}

function toServings(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function firstNumber(...values) {
  for (const value of values) {
    const n = parseGrams(value);
    if (n != null) {
      return n;
    }
  }
  return null;
}

function carbsFromNutrition(nutrition) {
  if (Array.isArray(nutrition)) {
    const entry = nutrition.find((item) =>
      String(item?.name ?? item?.label ?? "")
        .toLowerCase()
        .includes("carb"),
    );
    return entry ? parseGrams(entry.value ?? entry.amount) : null;
  }
  if (nutrition && typeof nutrition === "object") {
    return firstNumber(
      nutrition.carbohydrates,
      nutrition.Carbohydrates,
      nutrition.carbs,
      nutrition.carbohydrate,
    );
  }
  return null;
}

/**
 * Reads the carb data from a recipe in any of the shapes the app receives
 * (normalised recipe, raw API row, or rawRecipe inside a normalised recipe).
 *
 * Fields named "per serving" are used as they are. Other carb fields are
 * treated as whole-recipe totals and divided by the number of servings,
 * as Fan asked.
 */
export function getCarbsPerServing(recipe) {
  const raw = recipe?.rawRecipe ?? {};

  const perServing = firstNumber(
    recipe?.carbsPerServing,
    recipe?.carbs_per_serving,
    raw.carbsPerServing,
    raw.carbs_per_serving,
    recipe?.nutrition_per_serving?.carbohydrates,
    raw.nutrition_per_serving?.carbohydrates,
  );
  if (perServing != null) {
    return { carbsPerServing: perServing, reason: null };
  }

  const total = firstNumber(
    recipe?.carbohydrates,
    recipe?.carbs,
    raw.carbohydrates,
    raw.carbs,
    carbsFromNutrition(recipe?.nutrition),
    carbsFromNutrition(raw.nutrition),
  );
  if (total == null) {
    return { carbsPerServing: null, reason: UNCLASSIFIED_REASONS.missingCarbs };
  }

  // Screens fill in servings = 1 when the API has none, so use the API row when there is one.
  const hasRaw = Object.keys(raw).length > 0;
  const servings = toServings(
    hasRaw
      ? (raw.servings ?? raw.total_servings ?? raw.serving_count)
      : (recipe?.servings ?? recipe?.total_servings),
  );
  if (servings == null) {
    return {
      carbsPerServing: null,
      reason: UNCLASSIFIED_REASONS.missingServings,
    };
  }

  return {
    carbsPerServing: Math.round((total / servings) * 10) / 10,
    reason: null,
  };
}

export function getMealType(recipe) {
  const raw = recipe?.rawRecipe ?? {};
  return String(
    recipe?.category ??
      recipe?.meal_type ??
      raw.meal_type ??
      raw.category ??
      "",
  )
    .trim()
    .toLowerCase();
}

export function isClassifiedMealType(recipe) {
  return CLASSIFIED_MEAL_TYPES.includes(getMealType(recipe));
}

/** Level for a carb amount per serving, using the shared limits. */
export function carbLevelFor(carbsPerServing, limits = CARB_LIMITS) {
  if (carbsPerServing == null || !Number.isFinite(carbsPerServing)) {
    return null;
  }
  if (carbsPerServing <= limits.lowerMax) {
    return CARB_LEVELS.lower;
  }
  if (carbsPerServing <= limits.moderateMax) {
    return CARB_LEVELS.moderate;
  }
  return CARB_LEVELS.higher;
}

/**
 * Classifies one recipe.
 * Returns { level, label, carbsPerServing, reason }.
 * level and label are null when the recipe is unclassified, and reason says why.
 */
export function classifyRecipeCarbs(recipe, limits = CARB_LIMITS) {
  if (!isClassifiedMealType(recipe)) {
    return {
      level: null,
      label: null,
      carbsPerServing: null,
      reason: UNCLASSIFIED_REASONS.mealType,
    };
  }

  const { carbsPerServing, reason } = getCarbsPerServing(recipe);
  if (reason) {
    return { level: null, label: null, carbsPerServing: null, reason };
  }

  const level = carbLevelFor(carbsPerServing, limits);
  return { level, label: CARB_LABELS[level], carbsPerServing, reason: null };
}

/** Recipes that count as lower carb, for the "Lower carb" filter chip. */
export function filterLowerCarb(recipes, limits = CARB_LIMITS) {
  if (!Array.isArray(recipes)) {
    return [];
  }
  return recipes.filter(
    (recipe) => classifyRecipeCarbs(recipe, limits).level === CARB_LEVELS.lower,
  );
}
