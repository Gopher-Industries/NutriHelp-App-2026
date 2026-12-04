import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import mealPlanApi from "../../api/mealPlanApi";
import recipeApi from "../../api/recipeApi";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useAccessibility } from "../../context/AccessibilityContext";
import { useUser } from "../../context/UserContext";
import {
  getDailyMeals,
  removeDailyMealItem,
  saveDailyMeal,
} from "../../utils/dailyMealsStorage";
import { formatDisplayName, groupMealsByType, MEAL_TYPES } from "./mealPlanUiHelpers";

import { colors } from "../../theme";
const MEAL_ACCENTS = {
  breakfast: colors.warning,
  lunch: colors.successBright,
  dinner: colors.info,
};

const RECIPE_IMAGE_FALLBACKS = [
  "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?auto=format&fit=crop&w=900&q=80",
];

const DAY_CHIP_WIDTH = 56;
const DAY_CHIP_GAP = 8;
const DAY_ROW_SIDE_PADDING = 2;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function toIsoDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function isSameDay(left, right) {
  return toIsoDate(left) === toIsoDate(right);
}

function parseNumericCalories(value) {
  if (value == null || value === "") {
    return 0;
  }
  const parsed = Number(String(value).replace(/[^\d.]/g, ""));
  return Number.isFinite(parsed) ? Math.round(parsed) : 0;
}

function extractCaloriesFromRecipe(raw) {
  const direct =
    raw?.calories ?? raw?.calorie_count ?? raw?.total_calories ?? raw?.energy_kcal ?? raw?.kcal;
  let parsed = parseNumericCalories(direct);
  if (parsed > 0) {
    return parsed;
  }

  const nutrition = raw?.nutrition;
  if (nutrition && typeof nutrition === "object" && !Array.isArray(nutrition)) {
    parsed = parseNumericCalories(
      nutrition.calories ?? nutrition.Calories ?? nutrition.kcal ?? nutrition.total_calories
    );
    if (parsed > 0) {
      return parsed;
    }
  }

  if (Array.isArray(nutrition)) {
    const caloriesEntry = nutrition.find((entry) =>
      String(entry?.name ?? entry?.label ?? "")
        .toLowerCase()
        .includes("cal")
    );
    if (caloriesEntry) {
      parsed = parseNumericCalories(caloriesEntry.value ?? caloriesEntry.amount);
      if (parsed > 0) {
        return parsed;
      }
    }
  }

  return 0;
}

function extractRecipeLibraryRows(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.recipes)) return response.recipes;
  if (Array.isArray(response?.data?.recipes)) return response.data.recipes;
  return [];
}

function mapRecipeLibraryRow(row, index) {
  const fallbackImage = RECIPE_IMAGE_FALLBACKS[index % RECIPE_IMAGE_FALLBACKS.length];
  const title = row?.display_name ?? row?.recipe_name ?? row?.dish_name ?? "Untitled Recipe";
  const sourceMealType = String(row?.meal_type ?? "").trim().toLowerCase();
  const normalizedMealType = MEAL_TYPES.includes(sourceMealType) ? sourceMealType : "other";

  return {
    id: `library-${row?.id ?? index}`,
    recipeId: Number(row?.id) || null,
    title,
    imageUrl: String(row?.image_url ?? "").trim() || fallbackImage,
    calories: extractCaloriesFromRecipe(row),
    mealType: normalizedMealType,
    cuisine: String(row?.cuisine_name_snapshot ?? row?.cuisine_name ?? "").trim(),
    timeMinutes:
      Number(row?.total_time_minutes ?? row?.prep_time_minutes ?? row?.cook_time_minutes ?? 0) || 0,
    servings: Number(row?.servings ?? 1) || 1,
    difficulty: String(row?.difficulty ?? "Easy"),
    ingredients: Array.isArray(row?.ingredients) ? row.ingredients : [],
    instructions: Array.isArray(row?.instructions) ? row.instructions : [],
    sourceType: "recipe_library",
    rawRecipe: row,
  };
}

function buildRecipeDetailPayload(meal) {
  const numericId = Number(meal?.recipeId ?? meal?.id);
  return {
    recipeId: Number.isInteger(numericId) && numericId > 0 ? numericId : undefined,
    recipe: {
      id: String(meal?.recipeId ?? meal?.id ?? ""),
      recipe_id: meal?.recipeId ?? null,
      title: meal?.title ?? "Untitled Recipe",
      recipe_name: meal?.title ?? "Untitled Recipe",
      image_url: meal?.imageUrl ?? "",
      calories: meal?.calories ?? 0,
      time_minutes: meal?.timeMinutes ?? 0,
      servings: meal?.servings ?? 1,
      difficulty: meal?.difficulty ?? "Easy",
      ingredients: Array.isArray(meal?.ingredients) ? meal.ingredients : [],
      instructions: Array.isArray(meal?.instructions) ? meal.instructions : [],
      source: meal?.sourceType ?? "recipe_library",
      sourceType: meal?.sourceType ?? "recipe_library",
      cuisine_name: meal?.cuisine ?? "",
      rawRecipe: meal?.rawRecipe ?? meal,
    },
  };
}

function EmptyMealCard({ mealType, onAdd, fs, sh }) {
  return (
    <View style={styles.slotCard}>
      <View style={[styles.slotCardEmptyInner, { minHeight: sh(96) }]}>
        <Text style={[styles.slotEmptyTitle, { fontSize: fs(15) }]}>No meal selected</Text>
        <Text style={[styles.slotEmptySubtitle, { fontSize: fs(13) }]}>
          Choose a dish for {formatDisplayName(mealType)}
        </Text>
      </View>
      <Button
        label="+ Choose Meal"
        onPress={onAdd}
        style={[styles.slotPrimaryButton, { minHeight: sh(42), height: undefined }]}
        textStyle={[styles.slotPrimaryButtonText, { fontSize: fs(14) }]}
      />
    </View>
  );
}

function FilledMealCard({ meal, accentColor, onViewDetail, onRemove, fs, sh }) {
  return (
    <View style={styles.slotCard}>
      <Pressable
        style={[
          styles.removeMealBtn,
          { width: sh(30), height: sh(30), borderRadius: sh(15) },
        ]}
        onPress={onRemove}
        accessibilityRole="button"
        accessibilityLabel="Remove selected meal"
      >
        <Ionicons name="close" size={fs(16)} color={colors.textSlate500} />
      </Pressable>
      <View style={styles.filledRow}>
        <Image source={{ uri: meal.imageUrl }} style={styles.mealImage} resizeMode="cover" accessible={false} />
        <View style={styles.mealInfo}>
          <Text style={[styles.mealTitle, { fontSize: fs(16) }]} numberOfLines={2}>
            {meal.title}
          </Text>
          <Text
            style={[styles.mealCuisine, { color: accentColor, fontSize: fs(13) }]}
            numberOfLines={1}
          >
            {meal.cuisine || "Recipe Library"}
          </Text>
          <Text style={[styles.mealCalories, { fontSize: fs(13) }]}>
            {Math.round(meal.calories || 0)} kcal
          </Text>
        </View>
      </View>

      <View style={styles.slotActionRow}>
        <Pressable
          style={[styles.slotOutlineButton, { minHeight: sh(42) }]}
          onPress={onViewDetail}
          accessibilityRole="button"
          accessibilityLabel={`View details for ${meal.title}`}
        >
          <Text style={[styles.slotOutlineButtonText, { fontSize: fs(14) }]}>View detail</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function WeeklyPlanScreen({ navigation }) {
  const { user } = useUser();
  const { fs, sh } = useAccessibility();
  const [selectedDate, setSelectedDate] = useState(() => startOfDay(new Date()));
  const [status, setStatus] = useState("loading");
  const [groups, setGroups] = useState([]);
  const [draftMeals, setDraftMeals] = useState({});

  const [sheetVisible, setSheetVisible] = useState(false);
  const [sheetMealType, setSheetMealType] = useState("breakfast");
  const [searchText, setSearchText] = useState("");
  const [savingMealType, setSavingMealType] = useState(null);

  const [availableRecipes, setAvailableRecipes] = useState([]);
  const [recipesLoading, setRecipesLoading] = useState(false);

  const [monthPickerVisible, setMonthPickerVisible] = useState(false);
  const [monthCursor, setMonthCursor] = useState(() => ({
    month: new Date().getMonth(),
    year: new Date().getFullYear(),
  }));
  const [dayViewportWidth, setDayViewportWidth] = useState(0);

  const dayScrollRef = useRef(null);

  const selectedDateIso = useMemo(() => toIsoDate(selectedDate), [selectedDate]);
  const today = useMemo(() => startOfDay(new Date()), []);

  const monthLabel = useMemo(
    () => `${MONTH_NAMES[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`,
    [selectedDate]
  );

  const dayButtons = useMemo(() => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const days = getDaysInMonth(year, month);
    return Array.from({ length: days }, (_, idx) => {
      const day = idx + 1;
      return new Date(year, month, day);
    });
  }, [selectedDate]);

  const groupsByType = useMemo(() => {
    const map = new Map();
    groups.forEach((group) => {
      map.set(group.mealType, group);
    });
    return map;
  }, [groups]);

  const centerSelectedDay = useCallback(
    (animated = true) => {
      if (!dayViewportWidth || dayButtons.length === 0) {
        return;
      }

      const selectedIndex = Math.max(
        0,
        Math.min(dayButtons.length - 1, selectedDate.getDate() - 1)
      );

      const contentWidth =
        dayButtons.length * DAY_CHIP_WIDTH +
        Math.max(0, dayButtons.length - 1) * DAY_CHIP_GAP +
        DAY_ROW_SIDE_PADDING * 2;

      const rawOffset =
        selectedIndex * (DAY_CHIP_WIDTH + DAY_CHIP_GAP) +
        DAY_ROW_SIDE_PADDING -
        (dayViewportWidth / 2 - DAY_CHIP_WIDTH / 2);

      const maxOffset = Math.max(0, contentWidth - dayViewportWidth);
      const clampedOffset = Math.max(0, Math.min(rawOffset, maxOffset));

      dayScrollRef.current?.scrollTo({ x: clampedOffset, y: 0, animated });
    },
    [dayButtons.length, dayViewportWidth, selectedDate]
  );

  const loadDailyPlan = useCallback(
    async (date) => {
      const dateIso = toIsoDate(date);
      setStatus("loading");

      try {
        const local = await getDailyMeals(dateIso);
        setDraftMeals(local || {});

        try {
          const response = await mealPlanApi.getWeeklyPlan({ userId: user?.id });
          setGroups(
            groupMealsByType(
              response?.data?.items || response?.items || response?.mealPlans || [],
              dateIso
            )
          );
        } catch {
          setGroups(groupMealsByType([], dateIso));
        }

        setStatus("ready");
      } catch {
        setStatus("error");
      }
    },
    [user?.id]
  );

  const loadRecipeLibraryMeals = useCallback(async () => {
    setRecipesLoading(true);
    try {
      const response = await recipeApi.getRecipeLibraryForAddMeal({
        limit: 500,
        cacheBust: true,
      });
      const mapped = extractRecipeLibraryRows(response).map((row, index) =>
        mapRecipeLibraryRow(row, index)
      );
      setAvailableRecipes(mapped);
    } catch (error) {
      setAvailableRecipes([]);
      if (__DEV__) {
        console.warn("[WeeklyPlan] getRecipeLibraryForAddMeal failed:", error?.message ?? error);
      }
    } finally {
      setRecipesLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDailyPlan(selectedDate);
      loadRecipeLibraryMeals();
    }, [loadDailyPlan, loadRecipeLibraryMeals, selectedDate])
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      centerSelectedDay(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [centerSelectedDay]);

  const openAddMeal = useCallback((mealType) => {
    setSheetMealType(mealType);
    setSearchText("");
    setSheetVisible(true);
  }, []);

  const visibleOptions = useMemo(() => {
    const query = searchText.trim().toLowerCase();

    const pool = availableRecipes.filter((item) => item.mealType === sheetMealType);

    if (!query) {
      return pool;
    }

    return pool.filter((item) => {
      const title = String(item?.title ?? "").toLowerCase();
      const cuisine = String(item?.cuisine ?? "").toLowerCase();
      return title.includes(query) || cuisine.includes(query);
    });
  }, [availableRecipes, sheetMealType, searchText]);

  const applyMonthCursor = useCallback(() => {
    const targetYear = monthCursor.year;
    const targetMonth = monthCursor.month;
    const maxDay = getDaysInMonth(targetYear, targetMonth);
    const nextDay = Math.min(selectedDate.getDate(), maxDay);
    const nextDate = new Date(targetYear, targetMonth, nextDay);
    setSelectedDate(startOfDay(nextDate));
    setMonthPickerVisible(false);
  }, [monthCursor, selectedDate]);

  const jumpMonth = useCallback((delta) => {
    setSelectedDate((previous) => {
      const y = previous.getFullYear();
      const m = previous.getMonth();
      const d = previous.getDate();
      const candidate = new Date(y, m + delta, 1);
      const maxDay = getDaysInMonth(candidate.getFullYear(), candidate.getMonth());
      return startOfDay(new Date(candidate.getFullYear(), candidate.getMonth(), Math.min(d, maxDay)));
    });
  }, []);

  const handleSelectMeal = useCallback(
    async (meal) => {
      const selected = {
        ...meal,
        _id: `${meal.recipeId || meal.id}-${Date.now()}`,
      };

      setSheetVisible(false);
      setSavingMealType(sheetMealType);
      setDraftMeals((prev) => ({
        ...prev,
        [sheetMealType]: [...(Array.isArray(prev?.[sheetMealType]) ? prev[sheetMealType] : []), selected],
      }));

      try {
        await saveDailyMeal(selectedDateIso, sheetMealType, selected);
      } catch {
        // ignore local persistence failures
      }

      try {
        await mealPlanApi.saveMealToDaily({
          meal_type: sheetMealType,
          day: selectedDateIso,
          name: meal?.title ?? "Recipe",
          description: meal?.cuisine ? `Cuisine: ${meal.cuisine}` : "Saved from recipe library",
          calories: Number(meal?.calories) || 0,
          proteins: Number(meal?.rawRecipe?.protein ?? 0) || 0,
          fats: Number(meal?.rawRecipe?.fat ?? 0) || 0,
          sodium: Number(meal?.rawRecipe?.sodium ?? 0) || 0,
          fiber: Number(meal?.rawRecipe?.fiber ?? 0) || 0,
          vitamins: Number(meal?.rawRecipe?.vitamin_a ?? 0) + Number(meal?.rawRecipe?.vitamin_c ?? 0),
          ingredients: Array.isArray(meal?.ingredients)
            ? meal.ingredients.map((item) =>
              typeof item === "string"
                ? { item, amount: "" }
                : {
                  item: String(item?.name ?? item?.ingredient ?? "Ingredient"),
                  amount: String(item?.quantity ?? item?.amount ?? ""),
                }
            )
            : [],
        });
      } catch (error) {
        if (__DEV__) {
          console.warn("[WeeklyPlan] saveMealToDaily failed:", error?.message ?? error);
        }
      } finally {
        setSavingMealType(null);
      }
    },
    [selectedDateIso, sheetMealType, user?.id]
  );

  const handleRemoveMeal = useCallback(
    async (mealType, mealId, visibleMeals = []) => {
      const nextMeals = visibleMeals.filter(
        (item) => String(item?._id ?? item?.id ?? item?.recipeId) !== String(mealId)
      );

      setDraftMeals((previous) => ({
        ...previous,
        [mealType]: nextMeals,
      }));

      try {
        await removeDailyMealItem(selectedDateIso, mealType, mealId);
      } catch {
        // ignore local remove failures
      }
    },
    [selectedDateIso]
  );

  const handleOpenRecipeDetail = useCallback(
    (meal) => {
      const params = buildRecipeDetailPayload(meal);
      const parent = navigation.getParent();

      if (parent?.navigate) {
        parent.navigate("Recipes", {
          screen: "RecipeDetailScreen",
          params,
        });
        return;
      }

      navigation.navigate("RecipeDetailScreen", params);
    },
    [navigation]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => jumpMonth(-1)}
            style={[styles.monthArrowBtn, { width: sh(36), height: sh(36), borderRadius: sh(18) }]}
          >
            <Ionicons name="chevron-back" size={fs(18)} color={colors.textNavy} />
          </Pressable>
          <Pressable
            style={[styles.monthLabelBtn, { minHeight: sh(36) }]}
            onPress={() => {
              setMonthCursor({
                month: selectedDate.getMonth(),
                year: selectedDate.getFullYear(),
              });
              setMonthPickerVisible(true);
            }}
          >
            <Text style={[styles.monthLabelText, { fontSize: fs(18) }]}>{monthLabel}</Text>
            <Ionicons name="chevron-down" size={fs(16)} color={colors.textNavy} />
          </Pressable>
          <Pressable
            onPress={() => jumpMonth(1)}
            style={[styles.monthArrowBtn, { width: sh(36), height: sh(36), borderRadius: sh(18) }]}
          >
            <Ionicons name="chevron-forward" size={fs(18)} color={colors.textNavy} />
          </Pressable>
        </View>

        <ScrollView
          ref={dayScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onLayout={(event) => setDayViewportWidth(event.nativeEvent.layout.width)}
          contentContainerStyle={styles.dayRow}
        >
          {dayButtons.map((date) => {
            const active = isSameDay(date, selectedDate);
            const isToday = isSameDay(date, today);
            return (
              <Pressable
                key={date.toISOString()}
                style={[
                  styles.dayChip,
                  active ? styles.dayChipActive : null,
                  isToday && !active ? styles.dayChipToday : null,
                  { minHeight: sh(58), height: undefined },
                ]}
                onPress={() => setSelectedDate(startOfDay(date))}
              >
                <Text
                  style={[
                    styles.dayNumber,
                    { fontSize: fs(16) },
                    active ? styles.dayNumberActive : null,
                  ]}
                >
                  {date.getDate()}
                </Text>
                <Text
                  style={[
                    styles.dayWeek,
                    { fontSize: fs(11) },
                    active ? styles.dayWeekActive : null,
                  ]}
                >
                  {date.toLocaleDateString("en-US", { weekday: "short" })}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={[styles.pageTitle, { fontSize: fs(28) }]}>Meal Plan</Text>
        <Text style={[styles.pageSubtitle, { fontSize: fs(14) }]}>
          Choose meals for each meal time from Recipe Library
        </Text>
        <Pressable
          style={[styles.aiHeroCard, { minHeight: sh(64) }]}
          onPress={() => navigation.navigate("AIWeeklyPlanScreen")}
          android_ripple={{ color: colors.c_a7f3d0 }}
          accessibilityRole="button"
          accessibilityLabel="Generate AI 7-day meal plan"
        >
          <View
            style={[
              styles.aiHeroIconWrap,
              { width: sh(44), height: sh(44), borderRadius: sh(12) },
            ]}
          >
            <Text style={[styles.aiHeroIconEmoji, { fontSize: fs(22) }]}>✨</Text>
          </View>
          <View style={styles.aiHeroTextWrap}>
            <Text style={[styles.aiHeroTitle, { fontSize: fs(15) }]}>AI 7-day meal plan</Text>
            <Text style={[styles.aiHeroSubtitle, { fontSize: fs(12) }]}>
              Generate a personalised weekly plan
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={fs(18)} color={colors.success} />
        </Pressable>
        {__DEV__ && navigation.getState().routeNames.includes("NutritionSupport") && (
          <Pressable
            style={[styles.aiHeroCard, { minHeight: sh(64) }]}
            onPress={() => navigation.navigate("NutritionSupport")}
            accessibilityRole="button"
          >
            <Text style={[styles.aiHeroTitle, { fontSize: fs(15) }]}>
              Nutrition Support
            </Text>
          </Pressable>
        )}

        {status === "loading" ? (
          <LoadingSpinner
            message="Loading meal plan..."
            color={colors.primaryMuted}
            style={styles.loadingBox}
            textStyle={[styles.loadingText, { fontSize: fs(14) }]}
          />
        ) : status === "error" ? (
          <View style={styles.errorBox}>
            <Text style={[styles.errorText, { fontSize: fs(15) }]}>
              Could not load your meal plan.
            </Text>
            <Button
              label="Retry"
              onPress={() => loadDailyPlan(selectedDate)}
              style={[styles.retryBtn, { minHeight: sh(40), height: undefined }]}
              textStyle={styles.retryBtnText}
            />
          </View>
        ) : (
          <View style={styles.sectionWrap}>
            {MEAL_TYPES.map((mealType) => {
              const liveGroup = groupsByType.get(mealType);
              const liveMeals = liveGroup?.hasLiveData ? liveGroup?.recipes || [] : [];
              const hasLocalOverride = Object.prototype.hasOwnProperty.call(
                draftMeals ?? {},
                mealType
              );
              const localMeals = Array.isArray(draftMeals?.[mealType]) ? draftMeals[mealType] : [];
              const meals = hasLocalOverride ? localMeals : liveMeals;
              const accentColor = MEAL_ACCENTS[mealType] || colors.infoStrong;
              const saving = savingMealType === mealType;

              return (
                <View key={mealType} style={styles.slotSection}>
                  <View style={styles.slotHeader}>
                    <Text style={[styles.slotLabel, { color: accentColor, fontSize: fs(17) }]}>
                      {formatDisplayName(mealType)}
                    </Text>
                    {saving ? (
                      <LoadingSpinner size="small" color={accentColor} />
                    ) : null}
                  </View>

                  {meals.length > 0 ? (
                    <>
                      <View style={styles.mealList}>
                        {meals.map((meal, index) => (
                          <FilledMealCard
                            key={`${mealType}-${String(meal?._id ?? meal?.id ?? meal?.recipeId ?? index)}`}
                            meal={meal}
                            accentColor={accentColor}
                            fs={fs}
                            sh={sh}
                            onViewDetail={() => handleOpenRecipeDetail(meal)}
                            onRemove={() =>
                              handleRemoveMeal(
                                mealType,
                                meal?._id ?? meal?.id ?? meal?.recipeId,
                                meals
                              )
                            }
                          />
                        ))}
                      </View>
                      <Button
                        label="+ Add another meal"
                        onPress={() => openAddMeal(mealType)}
                        style={[styles.slotPrimaryButton, { minHeight: sh(42), height: undefined }]}
                        textStyle={[styles.slotPrimaryButtonText, { fontSize: fs(14) }]}
                      />
                    </>
                  ) : (
                    <EmptyMealCard
                      mealType={mealType}
                      onAdd={() => openAddMeal(mealType)}
                      fs={fs}
                      sh={sh}
                    />
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal transparent visible={sheetVisible} animationType="slide" onRequestClose={() => setSheetVisible(false)}>
        <View style={styles.sheetOverlay}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setSheetVisible(false)} />
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <Text style={[styles.sheetTitle, { fontSize: fs(18) }]}>
              Choose {formatDisplayName(sheetMealType)}
            </Text>

            <TextInput
              style={[
                styles.searchInput,
                { fontSize: fs(15), minHeight: sh(46), height: undefined },
              ]}
              placeholder="Search recipe library..."
              placeholderTextColor={colors.textMutedAlt}
              value={searchText}
              onChangeText={setSearchText}
            />

            {recipesLoading ? (
              <LoadingSpinner
                message="Loading recipes..."
                color={colors.primaryMuted}
                style={styles.sheetLoadingWrap}
                textStyle={[styles.sheetLoadingText, { fontSize: fs(14) }]}
              />
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {visibleOptions.length === 0 ? (
                  <EmptyState
                    message="No recipes found for this meal time."
                    style={styles.emptyResults}
                  />
                ) : (
                  visibleOptions.map((meal) => (
                    <View key={meal.id} style={[styles.optionRow, { minHeight: sh(58) }]}>
                      <Image source={{ uri: meal.imageUrl }} style={styles.optionImage} resizeMode="cover" />
                      <View style={styles.optionInfo}>
                        <Text style={[styles.optionTitle, { fontSize: fs(15) }]} numberOfLines={2}>
                          {meal.title}
                        </Text>
                        <Text style={[styles.optionMeta, { fontSize: fs(12) }]} numberOfLines={1}>
                          {meal.cuisine || "Recipe Library"}
                        </Text>
                        <Text style={[styles.optionCalories, { fontSize: fs(12) }]}>
                          {Math.round(meal.calories || 0)} kcal
                        </Text>
                      </View>
                      <Pressable
                        style={[styles.optionAddButton, { minHeight: sh(36) }]}
                        onPress={() => handleSelectMeal(meal)}
                        accessibilityRole="button"
                        accessibilityLabel={`Add ${meal.title}`}
                      >
                        <Text style={[styles.optionAddButtonText, { fontSize: fs(13) }]}>Add</Text>
                      </Pressable>
                    </View>
                  ))
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        transparent
        visible={monthPickerVisible}
        animationType="fade"
        onRequestClose={() => setMonthPickerVisible(false)}
      >
        <View style={styles.pickerOverlay}>
          <Pressable style={styles.pickerBackdrop} onPress={() => setMonthPickerVisible(false)} />
          <View style={styles.pickerCard}>
            <View style={styles.pickerYearRow}>
              <Pressable
                style={[
                  styles.pickerYearArrow,
                  { width: sh(34), height: sh(34), borderRadius: sh(17) },
                ]}
                onPress={() =>
                  setMonthCursor((prev) => ({
                    ...prev,
                    year: prev.year - 1,
                  }))
                }
              >
                <Ionicons name="chevron-back" size={fs(18)} color={colors.textNavy} />
              </Pressable>
              <Text style={[styles.pickerYearText, { fontSize: fs(20) }]}>{monthCursor.year}</Text>
              <Pressable
                style={[
                  styles.pickerYearArrow,
                  { width: sh(34), height: sh(34), borderRadius: sh(17) },
                ]}
                onPress={() =>
                  setMonthCursor((prev) => ({
                    ...prev,
                    year: prev.year + 1,
                  }))
                }
              >
                <Ionicons name="chevron-forward" size={fs(18)} color={colors.textNavy} />
              </Pressable>
            </View>

            <View style={styles.monthGrid}>
              {MONTH_NAMES.map((name, idx) => {
                const active = monthCursor.month === idx;
                return (
                  <Pressable
                    key={name}
                    style={[
                      styles.monthCell,
                      active ? styles.monthCellActive : null,
                      { minHeight: sh(38) },
                    ]}
                    onPress={() => setMonthCursor((prev) => ({ ...prev, month: idx }))}
                  >
                    <Text
                      style={[
                        styles.monthCellText,
                        { fontSize: fs(12) },
                        active ? styles.monthCellTextActive : null,
                      ]}
                    >
                      {name.slice(0, 3)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.pickerActionRow}>
              <Pressable
                style={[styles.pickerCancelBtn, { minHeight: sh(40) }]}
                onPress={() => setMonthPickerVisible(false)}
              >
                <Text style={[styles.pickerCancelText, { fontSize: fs(14) }]}>Cancel</Text>
              </Pressable>
              <Button
                label="Apply"
                onPress={applyMonthCursor}
                style={[styles.pickerApplyBtn, { minHeight: sh(40), height: undefined }]}
                textStyle={[styles.pickerApplyText, { fontSize: fs(14) }]}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.white },
  screen: { flex: 1, backgroundColor: colors.white },
  content: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 32 },

  headerRow: {
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  monthArrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  monthLabelBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
  },
  monthLabelText: { fontSize: 18, fontWeight: "700", color: colors.textNavy },

  dayRow: {
    paddingBottom: 8,
    paddingHorizontal: DAY_ROW_SIDE_PADDING,
    gap: 8,
  },
  dayChip: {
    width: 56,
    height: 58,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  dayChipActive: {
    borderColor: colors.primaryMuted,
    backgroundColor: colors.primaryMuted,
  },
  dayChipToday: {
    borderColor: colors.c_93c5fd,
    backgroundColor: colors.surfaceBlue,
  },
  dayNumber: { fontSize: 16, fontWeight: "800", color: colors.textNavy },
  dayNumberActive: { color: colors.white },
  dayWeek: { marginTop: 2, fontSize: 11, color: colors.textSecondary },
  dayWeekActive: { color: colors.surfaceInfo },

  pageTitle: { marginTop: 6, fontSize: 28, fontWeight: "800", color: colors.textNavy },
  pageSubtitle: { marginTop: 4, marginBottom: 14, fontSize: 14, color: colors.textSecondaryAlt },
  aiHeroCard: {
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.c_86efac,
    backgroundColor: colors.surfaceGreen,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 12,
  },
  aiHeroIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.c_d1fae5,
    marginRight: 10,
  },
  aiHeroIconEmoji: { fontSize: 22 },
  aiHeroTextWrap: { flex: 1, minWidth: 0 },
  aiHeroTitle: { fontSize: 15, fontWeight: "800", color: colors.success },
  aiHeroSubtitle: { marginTop: 2, fontSize: 12, color: colors.successTeal },

  loadingBox: { paddingVertical: 40, alignItems: "center" },
  loadingText: { marginTop: 10, fontSize: 14, color: colors.textSecondaryAlt },
  errorBox: { paddingVertical: 28, alignItems: "center" },
  errorText: { fontSize: 15, color: colors.dangerDark, marginBottom: 12 },
  retryBtn: {
    minHeight: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  retryBtnText: { color: colors.white, fontWeight: "700" },

  sectionWrap: { gap: 14 },
  slotSection: { marginBottom: 2 },
  slotHeader: {
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  slotLabel: { fontSize: 17, fontWeight: "700" },
  mealList: {
    gap: 10,
    marginBottom: 10,
  },

  slotCard: {
    position: "relative",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    padding: 12,
    shadowColor: colors.textSlate,
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 1,
  },
  removeMealBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    zIndex: 1,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.borderSlateSoft,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  slotCardEmptyInner: {
    minHeight: 96,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    paddingHorizontal: 10,
  },
  slotEmptyTitle: { fontSize: 15, fontWeight: "700", color: colors.textNavy },
  slotEmptySubtitle: { marginTop: 4, fontSize: 13, color: colors.textMutedAlt, textAlign: "center" },

  filledRow: { flexDirection: "row", alignItems: "center" },
  mealImage: { width: 84, height: 84, borderRadius: 12, backgroundColor: colors.border },
  mealInfo: { marginLeft: 10, flex: 1, minWidth: 0 },
  mealTitle: { fontSize: 16, fontWeight: "700", color: colors.textNavy },
  mealCuisine: { marginTop: 4, fontSize: 13, fontWeight: "600" },
  mealCalories: { marginTop: 4, fontSize: 13, color: colors.textSecondaryAlt },

  slotActionRow: { marginTop: 12, flexDirection: "row", gap: 10 },
  slotOutlineButton: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primaryMuted,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  slotOutlineButtonText: { fontSize: 14, fontWeight: "700", color: colors.primaryMuted },
  slotPrimaryButton: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primaryMuted,
  },
  slotPrimaryButtonText: { fontSize: 14, fontWeight: "700", color: colors.white },

  sheetLoading: { alignItems: "center", paddingVertical: 32 },
  sheetLoadingText: { marginTop: 10, fontSize: 14, color: colors.textMutedAlt },

  sheetOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15, 23, 42, 0.3)",
  },
  sheetBackdrop: { flex: 1 },
  sheetContainer: {
    maxHeight: "72%",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 48,
    height: 5,
    borderRadius: 999,
    backgroundColor: colors.borderStrong,
    marginBottom: 14,
  },
  sheetTitle: { fontSize: 18, fontWeight: "800", color: colors.textNavy, marginBottom: 10 },
  searchInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceSoft,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.textNavy,
    marginBottom: 8,
  },
  sheetLoadingWrap: { alignItems: "center", paddingVertical: 28 },
  sheetLoadingText: { marginTop: 8, fontSize: 14, color: colors.textSecondaryAlt },
  emptyResults: { alignItems: "center", paddingVertical: 30 },
  emptyResultsText: { fontSize: 14, color: colors.textMutedAlt },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceSlate,
    paddingVertical: 10,
    gap: 10,
  },
  optionImage: {
    width: 58,
    height: 58,
    borderRadius: 10,
    backgroundColor: colors.border,
  },
  optionInfo: { flex: 1, minWidth: 0 },
  optionTitle: { fontSize: 15, fontWeight: "700", color: colors.textNavy },
  optionMeta: { marginTop: 2, fontSize: 12, color: colors.textSlate500 },
  optionCalories: { marginTop: 2, fontSize: 12, color: colors.primaryMuted, fontWeight: "600" },
  optionAddButton: {
    minHeight: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 12,
  },
  optionAddButtonText: { color: colors.white, fontWeight: "700", fontSize: 13 },

  pickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.32)",
    alignItems: "center",
    justifyContent: "center",
    padding: 22,
  },
  pickerBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  pickerCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 18,
    backgroundColor: colors.white,
    padding: 14,
  },
  pickerYearRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  pickerYearArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerYearText: { fontSize: 20, fontWeight: "800", color: colors.textNavy },
  monthGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "space-between",
  },
  monthCell: {
    width: "23%",
    minHeight: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  monthCellActive: {
    borderColor: colors.primaryMuted,
    backgroundColor: colors.surfaceBlue,
  },
  monthCellText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.c_475569,
  },
  monthCellTextActive: {
    color: colors.infoDark,
  },
  pickerActionRow: {
    marginTop: 14,
    flexDirection: "row",
    gap: 8,
  },
  pickerCancelBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  pickerCancelText: { fontSize: 14, fontWeight: "700", color: colors.c_475569 },
  pickerApplyBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primaryMuted,
  },
  pickerApplyText: { fontSize: 14, fontWeight: "700", color: colors.white },
});
