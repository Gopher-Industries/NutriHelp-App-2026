import { SAMPLE_CARB_RECIPES } from "./sampleCarbRecipes";
import {
  CARB_LEVELS,
  UNCLASSIFIED_REASONS,
  classifyRecipeCarbs,
  filterLowerCarb,
} from "../../utils/carbClassification";

/**
 * FE-12: checks the Lower carb filter together with the search and cuisine
 * filters. matchesSearchAndCuisine mirrors the rules in SearchRecipesScreen
 * (title contains the search text, cuisine matches or "All").
 */
function matchesSearchAndCuisine(recipe, query, cuisine) {
  const text = query.trim().toLowerCase();
  const matchesQuery = text === "" || recipe.title.toLowerCase().includes(text);
  const matchesCuisine =
    cuisine === "All" ||
    String(recipe.cuisine ?? "").toLowerCase() === cuisine.toLowerCase();
  return matchesQuery && matchesCuisine;
}

function search(
  recipes,
  { query = "", cuisine = "All", lowerCarbOnly = false },
) {
  const list = recipes.filter((r) =>
    matchesSearchAndCuisine(r, query, cuisine),
  );
  return lowerCarbOnly ? filterLowerCarb(list) : list;
}

const ids = (list) => list.map((r) => r.id);

const MIXED = [
  {
    id: "a",
    title: "Chicken salad",
    category: "Lunch",
    cuisine: "Greek",
    servings: 2,
    carbohydrates: 40,
  },
  {
    id: "b",
    title: "Chicken curry",
    category: "Dinner",
    cuisine: "Indian",
    servings: 2,
    carbohydrates: 50,
  },
  {
    id: "c",
    title: "Fish tikka",
    category: "Dinner",
    cuisine: "Indian",
    servings: 2,
    carbohydrates: 120,
  },
  {
    id: "d",
    title: "Greek yoghurt bowl",
    category: "Breakfast",
    cuisine: "Greek",
    servings: 1,
    carbohydrates: 20,
  },
];

describe("sample recipes (FE-12)", () => {
  it("each sample gets the expected tag", () => {
    const levels = SAMPLE_CARB_RECIPES.map((r) => classifyRecipeCarbs(r).level);
    expect(levels).toEqual([
      CARB_LEVELS.lower,
      CARB_LEVELS.lower,
      CARB_LEVELS.moderate,
      CARB_LEVELS.higher,
      null,
      null,
    ]);
  });

  it("breakfast and missing servings stay unclassified for the right reason", () => {
    expect(classifyRecipeCarbs(SAMPLE_CARB_RECIPES[4]).reason).toBe(
      UNCLASSIFIED_REASONS.mealType,
    );
    expect(classifyRecipeCarbs(SAMPLE_CARB_RECIPES[5]).reason).toBe(
      UNCLASSIFIED_REASONS.missingServings,
    );
  });

  it("Lower carb keeps only the two lower carb samples", () => {
    expect(ids(search(SAMPLE_CARB_RECIPES, { lowerCarbOnly: true }))).toEqual([
      "sample-1",
      "sample-2",
    ]);
  });
});

describe("Lower carb with search and cuisine filters (FE-12)", () => {
  it("works with a cuisine filter", () => {
    expect(
      ids(search(MIXED, { cuisine: "Indian", lowerCarbOnly: true })),
    ).toEqual(["b"]);
    expect(
      ids(search(MIXED, { cuisine: "Greek", lowerCarbOnly: true })),
    ).toEqual(["a"]);
  });

  it("works with a search term", () => {
    expect(
      ids(search(MIXED, { query: "chicken", lowerCarbOnly: true })),
    ).toEqual(["a", "b"]);
    expect(ids(search(MIXED, { query: "tikka", lowerCarbOnly: true }))).toEqual(
      [],
    );
  });

  it("works with search and cuisine together", () => {
    expect(
      ids(
        search(MIXED, {
          query: "chicken",
          cuisine: "Indian",
          lowerCarbOnly: true,
        }),
      ),
    ).toEqual(["b"]);
  });

  it("gives the same result whichever filter runs first", () => {
    const carbFirst = filterLowerCarb(MIXED).filter((r) =>
      matchesSearchAndCuisine(r, "", "Greek"),
    );
    expect(ids(carbFirst)).toEqual(
      ids(search(MIXED, { cuisine: "Greek", lowerCarbOnly: true })),
    );
  });

  it("turning the filter off shows everything that matches again", () => {
    expect(ids(search(MIXED, { cuisine: "Indian" }))).toEqual(["b", "c"]);
  });

  it("searching for a higher carb recipe with Lower carb on gives an empty list", () => {
    expect(
      search(SAMPLE_CARB_RECIPES, { query: "lasagne", lowerCarbOnly: true }),
    ).toEqual([]);
    expect(ids(search(SAMPLE_CARB_RECIPES, { query: "lasagne" }))).toEqual([
      "sample-4",
    ]);
  });
});