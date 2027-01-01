import {
  CARB_LABELS,
  CARB_LEVELS,
  CARB_LIMITS,
  UNCLASSIFIED_REASONS,
  carbLevelFor,
  classifyRecipeCarbs,
  filterLowerCarb,
  getCarbsPerServing,
  parseGrams,
} from "./carbClassification";

function recipe(overrides = {}) {
  return {
    title: "Test recipe",
    category: "Dinner",
    servings: 1,
    carbohydrates: 20,
    ...overrides,
  };
}

describe("carbClassification (FE-12)", () => {
  describe("limits", () => {
    it("uses the limits confirmed by Fan", () => {
      expect(CARB_LIMITS).toEqual({ lowerMax: 30, moderateMax: 60 });
    });

    it.each([
      [0, CARB_LEVELS.lower],
      [30, CARB_LEVELS.lower],
      [30.1, CARB_LEVELS.moderate],
      [60, CARB_LEVELS.moderate],
      [60.1, CARB_LEVELS.higher],
      [120, CARB_LEVELS.higher],
    ])("%p g per serving is %p", (grams, level) => {
      expect(carbLevelFor(grams)).toBe(level);
    });

    it("accepts different limits when passed in", () => {
      expect(carbLevelFor(40, { lowerMax: 45, moderateMax: 90 })).toBe(
        CARB_LEVELS.lower,
      );
    });
  });

  describe("labels", () => {
    it("uses the approved carb wording", () => {
      expect(classifyRecipeCarbs(recipe({ carbohydrates: 20 })).label).toBe(
        "Lower carbohydrate option",
      );
      expect(classifyRecipeCarbs(recipe({ carbohydrates: 45 })).label).toBe(
        "Moderate carbohydrate option",
      );
      expect(classifyRecipeCarbs(recipe({ carbohydrates: 75 })).label).toBe(
        "Higher carbohydrate option",
      );
    });

    it("never uses banned or advice-like words", () => {
      Object.values(CARB_LABELS).forEach((label) => {
        expect(label).not.toMatch(
          /approved|safe|prescribed|diabetes-friendly/i,
        );
      });
    });
  });

  describe("per serving", () => {
    it("divides whole-recipe carbs by servings", () => {
      const result = classifyRecipeCarbs(
        recipe({ carbohydrates: 100, servings: 4 }),
      );
      expect(result.carbsPerServing).toBe(25);
      expect(result.level).toBe(CARB_LEVELS.lower);
    });

    it("uses a per-serving value as it is", () => {
      const result = classifyRecipeCarbs(
        recipe({ carbs_per_serving: 50, servings: 4 }),
      );
      expect(result.carbsPerServing).toBe(50);
      expect(result.level).toBe(CARB_LEVELS.moderate);
    });

    it("reads carbs from a nutrition list or object", () => {
      expect(
        getCarbsPerServing({
          servings: 2,
          nutrition: [{ name: "Carbohydrates", value: "80 g" }],
        }).carbsPerServing,
      ).toBe(40);
      expect(
        getCarbsPerServing({ servings: 1, nutrition: { carbohydrates: 35 } })
          .carbsPerServing,
      ).toBe(35);
    });

    it("reads carbs and meal type from rawRecipe", () => {
      const result = classifyRecipeCarbs({
        title: "Lentil stew",
        rawRecipe: {
          meal_type: "Lunch",
          carbohydrates: "90g",
          total_servings: 3,
        },
      });
      expect(result.carbsPerServing).toBe(30);
      expect(result.level).toBe(CARB_LEVELS.lower);
    });
  });

  it("uses servings from the API row, not the default added by the screen", () => {
    const result = classifyRecipeCarbs({
      category: "Dinner",
      servings: 1,
      rawRecipe: { meal_type: "Dinner", carbohydrates: 100 },
    });
    expect(result.reason).toBe(UNCLASSIFIED_REASONS.missingServings);
  });

  it("uses nutrition_per_serving from the API as it is", () => {
    const result = classifyRecipeCarbs({
      category: "lunch",
      servings: 4,
      rawRecipe: {
        meal_type: "lunch",
        servings: 4,
        carbohydrates: 60,
        nutrition_per_serving: { carbohydrates: 60, sugar: 8 },
      },
    });
    expect(result.carbsPerServing).toBe(60);
    expect(result.level).toBe(CARB_LEVELS.moderate);
  });

  describe("unclassified recipes", () => {
    it.each(["Breakfast", "Snack", "Dessert", "", undefined])(
      "leaves %p recipes unclassified",
      (category) => {
        const result = classifyRecipeCarbs(recipe({ category }));
        expect(result.level).toBeNull();
        expect(result.reason).toBe(UNCLASSIFIED_REASONS.mealType);
      },
    );

    it("classifies lunch and dinner in any letter case", () => {
      expect(classifyRecipeCarbs(recipe({ category: "LUNCH" })).level).toBe(
        CARB_LEVELS.lower,
      );
      expect(classifyRecipeCarbs(recipe({ category: " dinner " })).level).toBe(
        CARB_LEVELS.lower,
      );
    });

    it("does not guess when carbs are missing", () => {
      const result = classifyRecipeCarbs(recipe({ carbohydrates: undefined }));
      expect(result.level).toBeNull();
      expect(result.reason).toBe(UNCLASSIFIED_REASONS.missingCarbs);
    });

    it("does not guess when servings are missing or zero", () => {
      expect(classifyRecipeCarbs(recipe({ servings: undefined })).reason).toBe(
        UNCLASSIFIED_REASONS.missingServings,
      );
      expect(classifyRecipeCarbs(recipe({ servings: 0 })).reason).toBe(
        UNCLASSIFIED_REASONS.missingServings,
      );
    });

    it("ignores values that are not numbers", () => {
      expect(parseGrams("lots")).toBeNull();
      expect(parseGrams(-5)).toBeNull();
      expect(classifyRecipeCarbs(recipe({ carbohydrates: "-" })).reason).toBe(
        UNCLASSIFIED_REASONS.missingCarbs,
      );
    });
  });

  describe("filterLowerCarb", () => {
    it("keeps only lower carb lunch and dinner recipes", () => {
      const recipes = [
        recipe({ title: "A", carbohydrates: 20 }),
        recipe({ title: "B", carbohydrates: 45 }),
        recipe({ title: "C", carbohydrates: 10, category: "Breakfast" }),
        recipe({ title: "D", carbohydrates: undefined }),
      ];
      expect(filterLowerCarb(recipes).map((r) => r.title)).toEqual(["A"]);
    });

    it("returns an empty list for bad input", () => {
      expect(filterLowerCarb(null)).toEqual([]);
    });
  });
});
