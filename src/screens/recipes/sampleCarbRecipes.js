/**
 * DEV ONLY sample recipes for FE-12.
 *
 * The deployed backend doesn't serve the recipe-library endpoints yet, so recipe
 * search is empty on mobile. These let us check the carb filter and tags in
 * development builds only (__DEV__). Remove them once real recipes load.
 *
 * Carbs are whole-recipe totals, so the classifier divides them by servings.
 */
function sample(id, title, mealType, servings, carbohydrates) {
  return {
    id,
    recipe_id: id,
    title: `Sample: ${title}`,
    category: mealType,
    meal_type: mealType,
    cuisine: "Sample",
    cuisine_name: "Sample",
    servings,
    carbohydrates,
    calories: null,
    rating: 0,
    totalRatings: 0,
    imageUrl: "",
    ingredients: [],
    instructions: [],
    nutrition:
      carbohydrates == null
        ? []
        : [{ name: "Carbohydrates", value: `${carbohydrates} g` }],
    source: "sample",
    sourceType: "sample",
    rawRecipe: {},
  };
}

export const SAMPLE_CARB_RECIPES = [
  sample("sample-1", "Grilled chicken salad", "Lunch", 2, 40), // 20 g per serving: lower
  sample("sample-2", "Salmon with greens", "Dinner", 2, 30), // 15 g per serving: lower
  sample("sample-3", "Lentil & veg stew", "Dinner", 4, 160), // 40 g per serving: moderate
  sample("sample-4", "Beef lasagne", "Dinner", 4, 280), // 70 g per serving: higher
  sample("sample-5", "Berry oat bowl", "Breakfast", 1, 45), // breakfast: not classified
  sample("sample-6", "Chicken wrap", "Lunch", undefined, 50), // no servings: not classified
];