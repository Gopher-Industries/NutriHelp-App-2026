import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import recipeApi from "../../api/recipeApi";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useAccessibility } from "../../context/AccessibilityContext";
import { useUser } from "../../context/UserContext";
import { SafeAreaView } from "react-native-safe-area-context";
import { getBookmarkedRecipes } from "../../utils/recipeBookmarks";
import CarbTag, { getCarbTag } from "../../components/common/CarbTag";

import { colors } from "../../theme";
export const COLUMN_GAP = 16;
const NUM_COLUMNS = 2;
const H_PADDING = 18;

/** Home `mealsCard`-style elevated surface */
const SURFACE_SHADOW = {
  shadowColor: colors.textSlate,
  shadowOpacity: 0.05,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 8 },
  elevation: 2,
};
const SURFACE_BORDER = {
  borderRadius: 16,
  borderWidth: 1,
  borderColor: colors.surfaceBlueWash,
  backgroundColor: colors.white,
};

/** Home `statCard`-style lighter lift (search row, chips) */
const SURFACE_SHADOW_SUBTLE = {
  shadowColor: colors.textSlate,
  shadowOpacity: 0.05,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 6 },
  elevation: 1,
};

const C = {
  primary: colors.primaryDeepAlt,
  stone100: colors.c_f5f5f4,
  stone200: colors.c_e7e5e4,
  slate900: colors.textSlate,
  slate800: colors.textSlate800,
  slate600: colors.c_475569,
  gray200: colors.border,
  gray300: colors.borderStrong,
  gray400: colors.textMuted,
  gray700: colors.textGray700,
  white: colors.white,
};

/** Fixed layout so every card matches; title area always reserves two lines. */
const RECIPE_CARD_IMAGE_H = 112;
const RECIPE_CARD_TITLE_LINE_HEIGHT = 24;
const RECIPE_CARD_TITLE_MAX_LINES = 2;
const RECIPE_CARD_TITLE_BLOCK_H =
  RECIPE_CARD_TITLE_LINE_HEIGHT * RECIPE_CARD_TITLE_MAX_LINES;
const RECIPE_CARD_CONTENT_PAD_V = 12;
const RECIPE_CARD_TITLE_META_GAP = 8;
const RECIPE_CARD_META_ROW_H = 24;
export const RECIPE_CARD_HEIGHT =
  RECIPE_CARD_IMAGE_H +
  RECIPE_CARD_CONTENT_PAD_V +
  RECIPE_CARD_TITLE_BLOCK_H +
  RECIPE_CARD_TITLE_META_GAP +
  RECIPE_CARD_META_ROW_H +
  RECIPE_CARD_CONTENT_PAD_V;

const flatListScrollProps = {
  bounces: false,
  alwaysBounceVertical: false,
  ...(Platform.OS === "ios" ? { decelerationRate: "normal" } : {}),
  ...(Platform.OS === "android"
    ? { overScrollMode: "never", removeClippedSubviews: false }
    : {}),
};

const horizontalScrollProps = {
  bounces: false,
  alwaysBounceHorizontal: false,
  ...(Platform.OS === "ios" ? { decelerationRate: "normal" } : {}),
  ...(Platform.OS === "android" ? { overScrollMode: "never" } : {}),
};
function extractUserId(user) {
  const candidates = [user?.id, user?.userId, user?.user_id, user?.profile?.id];
  for (const value of candidates) {
    if (value == null || value === "") {
      continue;
    }
    const n = Number(value);
    if (Number.isFinite(n)) {
      return n;
    }
  }
  return null;
}

export function useRecipeCardWidth() {
  const { width } = useWindowDimensions();
  return useMemo(
    () => (width - H_PADDING * 2 - COLUMN_GAP) / NUM_COLUMNS,
    [width]
  );
}

function parseNumericCalories(value) {
  if (value == null || value === "") {
    return null;
  }
  const n = Number(String(value).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? Math.round(n) : null;
}

export function extractCaloriesFromRecipe(raw) {
  const direct =
    raw?.calories ??
    raw?.calorie_count ??
    raw?.total_calories ??
    raw?.energy_kcal ??
    raw?.kcal ??
    raw?.energy;
  let parsed = parseNumericCalories(direct);
  if (parsed != null) {
    return parsed;
  }

  const nut = raw?.nutrition;
  if (nut && typeof nut === "object" && !Array.isArray(nut)) {
    parsed = parseNumericCalories(
      nut.calories ?? nut.Calories ?? nut.kcal ?? nut.total_calories
    );
    if (parsed != null) {
      return parsed;
    }
  }

  if (Array.isArray(raw?.nutrition)) {
    const calEntry = raw.nutrition.find((item) =>
      String(item?.name ?? item?.label ?? "")
        .toLowerCase()
        .includes("cal")
    );
    if (calEntry) {
      parsed = parseNumericCalories(calEntry.value ?? calEntry.amount);
      if (parsed != null) {
        return parsed;
      }
    }
  }

  return null;
}

function pickRecipeImageUrl(raw) {
  const candidates = [raw?.imageUrl, raw?.image_url, raw?.thumbnail_url, raw?.recipe_image_url];
  for (const candidate of candidates) {
    const s = String(candidate ?? "").trim();
    if (s) {
      return s;
    }
  }
  return "";
}

function pickRecipeCuisine(raw) {
  const candidates = [
    raw?.cuisine,
    raw?.cuisine_name,
    raw?.cuisine_name_snapshot,
    raw?.rawRecipe?.cuisine_name_snapshot,
    raw?.rawRecipe?.cuisine_name,
    raw?.rawRecipe?.cuisine,
  ];
  for (const candidate of candidates) {
    const s = String(candidate ?? "").trim();
    if (s) {
      return s;
    }
  }
  return "";
}

export function normalizeRecipe(raw, index) {
  const rating =
    Number(raw?.rating ?? raw?.avg_rating ?? raw?.average_rating ?? 0) || 0;
  const totalRatings =
    Number(raw?.totalRatings ?? raw?.total_ratings ?? raw?.rating_count ?? raw?.num_ratings ?? 0) ||
    0;

  const normalizedNutrition = Array.isArray(raw?.nutrition)
    ? raw.nutrition.map((item) => ({
        name: item?.name ?? item?.label ?? "Nutrition",
        value: String(item?.value ?? item?.amount ?? "-"),
      }))
    : raw?.nutrition && typeof raw.nutrition === "object"
      ? Object.entries(raw.nutrition).map(([key, value]) => ({
          name: key.charAt(0).toUpperCase() + key.slice(1),
          value: String(value ?? "-"),
        }))
      : [];

  return {
    id: String(
      raw?.id ??
        raw?.recipe_id ??
        raw?.recipeId ??
        raw?.local_client_id ??
        raw?.localId ??
        `${raw?.title ?? raw?.name ?? "recipe"}-${index + 1}`
    ),
    title: raw?.title ?? raw?.name ?? raw?.recipe_name ?? "Untitled Recipe",
    description: raw?.description ?? raw?.summary ?? raw?.details ?? "",
    category: String(raw?.category ?? raw?.meal_type ?? "").trim() || "Recommended",
    cuisine: pickRecipeCuisine(raw),
    cuisine_name: pickRecipeCuisine(raw),
    timeMinutes: Number(raw?.timeMinutes ?? raw?.time_minutes ?? raw?.time ?? 10),
    servings: Number(raw?.servings ?? raw?.serving_count ?? 1),
    difficulty: raw?.difficulty ?? raw?.level ?? "Easy",
    calories: extractCaloriesFromRecipe(raw),
    rating,
    totalRatings,
    ingredients: Array.isArray(raw?.ingredients)
      ? raw.ingredients.map((item) => ({
          quantity: String(item?.quantity ?? item?.amount ?? ""),
          unit: String(item?.unit ?? "").trim(),
          name: item?.name ?? item?.ingredient ?? "Ingredient",
        }))
      : [],
    instructions: Array.isArray(raw?.instructions)
      ? raw.instructions.map((step, stepIndex) => ({
          number: Number(step?.number ?? step?.step ?? stepIndex + 1),
          title: step?.title ?? `Step ${stepIndex + 1}`,
          description: step?.description ?? step?.content ?? "",
        }))
      : [],
    nutrition: normalizedNutrition,
    imageUrl: pickRecipeImageUrl(raw),
    source: raw?.source ?? raw?.sourceType ?? "",
    sourceType: raw?.sourceType ?? raw?.source ?? "",
    authorName: raw?.authorName ?? raw?.author_name ?? "",
    author_name: raw?.author_name ?? raw?.authorName ?? "",
    authorId: raw?.authorId ?? raw?.author_user_id ?? null,
    author_user_id: raw?.author_user_id ?? raw?.authorId ?? null,
    rawRecipe: raw?.rawRecipe ?? raw,
  };
}

function getReviewSourceType(recipe) {
  const normalized = String(recipe?.sourceType ?? recipe?.source ?? "")
    .trim()
    .toLowerCase();
  if (normalized.includes("community")) {
    return "community";
  }
  if (
    normalized === "recipe_library" ||
    normalized.includes("library") ||
    normalized.includes("catalog")
  ) {
    return "recipe_library";
  }
  return "";
}

function mergeReviewSummaryIntoRecipe(recipe, summaries) {
  const sourceType = getReviewSourceType(recipe);
  const key = recipeApi.getRecipeReviewKey(sourceType, recipe?.id ?? recipe?.recipe_id);
  if (!key || !summaries || typeof summaries !== "object") {
    return recipe;
  }

  const summary = summaries[key];
  if (!summary || typeof summary !== "object") {
    return recipe;
  }

  const nextRatingRaw = Number(summary.averageRating ?? summary.rating);
  const nextTotalRaw = Number(summary.reviewCount ?? summary.count);
  const nextRating = Number.isFinite(nextRatingRaw) ? Math.max(0, nextRatingRaw) : 0;
  const nextTotal = Number.isFinite(nextTotalRaw) ? Math.max(0, nextTotalRaw) : 0;

  return {
    ...recipe,
    rating: nextRating,
    totalRatings: nextTotal,
  };
}

async function enrichRecipesWithReviewSummary(recipes) {
  if (!Array.isArray(recipes) || recipes.length === 0) {
    return recipes;
  }

  const items = recipes
    .map((recipe) => ({
      sourceType: getReviewSourceType(recipe),
      recipeId: recipe?.id ?? recipe?.recipe_id,
    }))
    .filter((item) => item.sourceType && item.recipeId != null);

  if (items.length === 0) {
    return recipes;
  }

  const summaries = await recipeApi.fetchRecipeReviewSummaries(items);
  return recipes.map((recipe) => mergeReviewSummaryIntoRecipe(recipe, summaries));
}

export function extractRecipeList(response) {
  if (Array.isArray(response)) {
    return response;
  }
  if (Array.isArray(response?.recipes)) {
    return response.recipes;
  }
  if (Array.isArray(response?.data?.recipes)) {
    return response.data.recipes;
  }
  if (Array.isArray(response?.data)) {
    return response.data;
  }
  if (Array.isArray(response?.content)) {
    return response.content;
  }
  if (Array.isArray(response?.items)) {
    return response.items;
  }
  if (Array.isArray(response?.results)) {
    return response.results;
  }
  return [];
}

export function FilterChips({ filters, selectedFilter, onSelect, fs, sh }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.chipScroll}
      contentContainerStyle={styles.chipScrollContent}
      {...horizontalScrollProps}
    >
      {filters.map((filter) => {
        const isSelected = filter === selectedFilter;

        return (
          <Pressable
            key={filter}
            onPress={() => onSelect(filter)}
            style={[
              styles.chip,
              isSelected ? styles.chipSelected : styles.chipUnselected,
              { minHeight: sh ? sh(44) : 44 },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                fs ? { fontSize: fs(16) } : null,
                isSelected ? styles.chipTextSelected : null,
              ]}
            >
              {filter}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function RecipeCard({ recipe, onPress, cardWidth, fs, sh }) {
  const avgRating = Number(recipe?.rating) || 0;
  const reviewCount = Number(recipe?.totalRatings) || 0;
  const shouldShowScore = avgRating > 0 || reviewCount > 0;
  const title = recipe?.title ?? "";
  const carbTag = getCarbTag(recipe);
  const imageUri = String(recipe?.imageUrl ?? "").trim();
  const titleLineHeight = fs ? fs(RECIPE_CARD_TITLE_LINE_HEIGHT) : RECIPE_CARD_TITLE_LINE_HEIGHT;
  const titleBlockMinH = titleLineHeight * RECIPE_CARD_TITLE_MAX_LINES;
  const metaRowMinH = sh ? sh(RECIPE_CARD_META_ROW_H) : RECIPE_CARD_META_ROW_H;
  const cardMinHeight =
    RECIPE_CARD_IMAGE_H +
    RECIPE_CARD_CONTENT_PAD_V +
    titleBlockMinH +
    RECIPE_CARD_TITLE_META_GAP +
    metaRowMinH +
    RECIPE_CARD_CONTENT_PAD_V;

  const showFullTitle = () => {
    if (!title.trim()) {
      return;
    }
    Alert.alert("Recipe", title);
  };

  return (
    <Pressable
      onPress={() => onPress?.(recipe)}
      onLongPress={showFullTitle}
      accessibilityRole="button"
      accessibilityLabel={[title || "Recipe", carbTag?.accessibilityText].filter(Boolean).join(". ")}
      accessibilityHint="Opens recipe. Long press to show the full name."
      delayLongPress={350}
      style={[
        SURFACE_SHADOW,
        SURFACE_BORDER,
        {
          width: cardWidth,
          minHeight: cardMinHeight,
          minWidth: 44,
          alignSelf: "flex-start",
          flexShrink: 0,
        },
      ]}
    >
      <View style={styles.cardClip}>
      <CarbTag recipe={recipe} fs={fs} />
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={{ height: RECIPE_CARD_IMAGE_H, width: "100%" }}
          resizeMode="cover"
        />
      ) : (
        <View
          style={[styles.imagePlaceholder, { height: RECIPE_CARD_IMAGE_H }]}
          accessibilityRole="image"
          accessibilityLabel="No recipe image"
        >
          <Ionicons name="image-outline" size={fs ? fs(40) : 40} color={colors.c_a8a29e} />
        </View>
      )}

      <View
        style={{
          paddingHorizontal: RECIPE_CARD_CONTENT_PAD_V,
          paddingTop: RECIPE_CARD_CONTENT_PAD_V,
          paddingBottom: RECIPE_CARD_CONTENT_PAD_V,
        }}
      >
        <View
          style={{
            minHeight: titleBlockMinH,
            marginBottom: RECIPE_CARD_TITLE_META_GAP,
          }}
        >
          <Text
            numberOfLines={RECIPE_CARD_TITLE_MAX_LINES}
            ellipsizeMode="tail"
            style={[
              styles.cardTitle,
              {
                fontSize: fs ? fs(16) : 16,
                lineHeight: titleLineHeight,
              },
            ]}
          >
            {title}
          </Text>
        </View>

        <View style={[styles.metaRow, { minHeight: metaRowMinH }]}>
          <View style={styles.metaLeft}>
            <Ionicons name="star" size={fs ? fs(15) : 15} color={colors.warning} />
            <Text
              style={[
                styles.metaRating,
                { marginLeft: 4, fontSize: fs ? fs(14) : 14 },
              ]}
              numberOfLines={1}
            >
              {shouldShowScore ? avgRating.toFixed(1) : "—"}
            </Text>
            {reviewCount > 0 ? (
              <Text
                style={[
                  styles.metaCount,
                  { marginLeft: 4, fontSize: fs ? fs(12) : 12 },
                ]}
                numberOfLines={1}
              >
                ({reviewCount})
              </Text>
            ) : null}
          </View>
          <Text
            style={[
              styles.kcalText,
              { flexShrink: 0, fontSize: fs ? fs(14) : 14 },
            ]}
            numberOfLines={1}
          >
            {recipe?.calories != null ? `${recipe.calories} kcal` : "—"}
          </Text>
        </View>
      </View>
      </View>
    </Pressable>
  );
}

async function fetchListFromApi(userId) {
  const primary = await recipeApi.getRecipes({ userId });
  return extractRecipeList(primary);
}

function SearchEntryBar({ onPress, fs, sh }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.searchEntryBar, { minHeight: sh(48) }]}
      accessibilityRole="button"
      accessibilityLabel="Open recipe search"
    >
      <Ionicons name="search-outline" size={fs(22)} color={colors.textMuted} />
      <Text style={[styles.searchEntryText, { fontSize: fs(16) }]}>Search recipes…</Text>
    </Pressable>
  );
}

export default function RecipeListScreen({ navigation, route }) {
  const { user } = useUser();
  const { fs, sh } = useAccessibility();
  const userId = useMemo(() => extractUserId(user), [user]);
  const effectiveUserId = userId ?? 0;
  const createdAt = route?.params?.createdAt;

  const [browseRecipes, setBrowseRecipes] = useState([]);
  const [browseLoading, setBrowseLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [bookmarkedRecipes, setBookmarkedRecipes] = useState([]);
  const cardWidth = useRecipeCardWidth();

  const loadBrowseAndMerge = useCallback(async (refreshing = false) => {
    if (refreshing) {
      setIsRefreshing(true);
    } else {
      setBrowseLoading(true);
    }

    try {
      const [list, bookmarks] = await Promise.all([
        fetchListFromApi(effectiveUserId),
        getBookmarkedRecipes(effectiveUserId),
      ]);
      const mapped = list.map((item, i) => normalizeRecipe(item, i));
      const mappedBookmarks = bookmarks.map((item, i) => normalizeRecipe(item, i));
      const [mappedWithReviews, bookmarksWithReviews] = await Promise.all([
        enrichRecipesWithReviewSummary(mapped).catch(() => mapped),
        enrichRecipesWithReviewSummary(mappedBookmarks).catch(() => mappedBookmarks),
      ]);
      setBrowseRecipes(mappedWithReviews);
      setBookmarkedRecipes(bookmarksWithReviews);
    } catch (error) {
      if (__DEV__) {
        const status = error?.status ?? error?.response?.status;
        const data = error?.data ?? error?.response?.data;
        console.warn("[RecipeList] recipeApi.getRecipes failed:", {
          message: error?.message ?? error,
          status,
          data,
        });
      }

      setBrowseRecipes([]);
      setBookmarkedRecipes([]);
    } finally {
      if (refreshing) {
        setIsRefreshing(false);
      } else {
        setBrowseLoading(false);
      }
    }
  }, [effectiveUserId]);

  useEffect(() => {
    loadBrowseAndMerge();
  }, [loadBrowseAndMerge, createdAt]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      (async () => {
        try {
          const bookmarks = await getBookmarkedRecipes(effectiveUserId);
          if (active) {
            const mappedBookmarks = bookmarks.map((item, i) => normalizeRecipe(item, i));
            const bookmarksWithReviews = await enrichRecipesWithReviewSummary(mappedBookmarks).catch(
              () => mappedBookmarks
            );
            setBookmarkedRecipes(bookmarksWithReviews);
          }
        } catch {
          if (active) {
            setBookmarkedRecipes([]);
          }
        }
      })();

      return () => {
        active = false;
      };
    }, [effectiveUserId])
  );

  const handleRecipePress = (recipe) => {
    const isCommunity =
      String(recipe?.source ?? recipe?.sourceType ?? "")
        .toLowerCase()
        .includes("community");
    navigation?.navigate?.("RecipeDetailScreen", {
      recipeId: isCommunity ? undefined : recipe.id,
      recipe,
    });
  };

  const renderBrowseEmpty = () => (
    <EmptyState message="No recipes found." style={styles.emptyBox} />
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.pageChrome}>
      <View style={styles.brandHeader}>
        <View style={styles.headerSideSpacer} />
        <Text style={[styles.logoText, { fontSize: fs(14) }]}>NutriHelp</Text>
        <View style={styles.headerSideSpacer} />
      </View>
      <View style={styles.screen}>
      <View style={styles.headerRow}>
        <Text style={[styles.pageTitle, { fontSize: fs(24) }]}>My recipe</Text>
        <Button
          label="Create recipe"
          onPress={() => navigation?.navigate?.("CreateRecipeScreen")}
          style={[styles.primaryBtn, { minHeight: sh(44) }]}
          textStyle={[styles.primaryBtnText, { fontSize: fs(16) }]}
        />
      </View>

      <SearchEntryBar
        onPress={() => navigation?.navigate?.("SearchRecipesScreen", {})}
        fs={fs}
        sh={sh}
      />

      {bookmarkedRecipes.length > 0 ? (
        <View style={styles.bookmarksSection}>
          <View style={styles.bookmarksHeader}>
            <Ionicons name="bookmark" size={fs(18)} color={C.primary} />
            <Text style={[styles.bookmarksTitle, { fontSize: fs(15) }]}>Bookmarked</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.bookmarksRow}
            {...horizontalScrollProps}
          >
            {bookmarkedRecipes.slice(0, 10).map((item) => (
              <Pressable
                key={`bookmark-${item.id}`}
                style={styles.bookmarkItem}
                onPress={() => handleRecipePress(item)}
              >
                {String(item?.imageUrl ?? "").trim() ? (
                  <Image source={{ uri: String(item.imageUrl).trim() }} style={styles.bookmarkImage} />
                ) : (
                  <View style={styles.bookmarkImagePlaceholder}>
                    <Ionicons name="image-outline" size={fs(22)} color={colors.c_a8a29e} />
                  </View>
                )}
                <Text
                  style={[styles.bookmarkName, { fontSize: fs(13), minHeight: sh(48) }]}
                  numberOfLines={2}
                >
                  {item.title}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {browseLoading ? (
        <LoadingSpinner
          size="small"
          color={C.primary}
          message="Loading recipes…"
          style={styles.loadingBox}
          textStyle={[styles.loadingText, { fontSize: fs(16) }]}
        />
      ) : null}

      <FlatList
        data={browseLoading ? [] : browseRecipes}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <RecipeCard
            recipe={item}
            onPress={handleRecipePress}
            cardWidth={cardWidth}
            fs={fs}
            sh={sh}
          />
        )}
        numColumns={2}
        {...flatListScrollProps}
        style={[
          { flex: 1, minHeight: 0 },
          Platform.OS === "web" ? { overscrollBehavior: "none" } : null,
        ]}
        columnWrapperStyle={{
          marginBottom: COLUMN_GAP,
          columnGap: COLUMN_GAP,
          alignItems: "flex-start",
        }}
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={browseLoading ? null : renderBrowseEmpty}
        refreshing={isRefreshing}
        onRefresh={() => loadBrowseAndMerge(true)}
      />
      </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  chipScroll: { flexGrow: 0, flexShrink: 0, alignSelf: "stretch" },
  chipScrollContent: { paddingRight: 8, alignItems: "flex-start", marginBottom: 16 },
  chip: {
    marginRight: 12,
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 1,
  },
  chipUnselected: {
    borderColor: colors.surfaceBlueWash,
    backgroundColor: C.white,
  },
  chipSelected: {
    borderColor: C.primary,
    backgroundColor: C.primary,
  },
  chipText: {
    fontSize: 16,
    color: C.gray700,
  },
  chipTextSelected: {
    fontWeight: "600",
    color: C.white,
  },
  cardClip: {
    flex: 1,
    overflow: "hidden",
    borderRadius: 16,
  },
  imagePlaceholder: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.border,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.c_202633,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metaLeft: {
    minHeight: 0,
    minWidth: 0,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  metaRating: {
    fontSize: 14,
    fontWeight: "500",
    color: C.slate800,
  },
  metaCount: {
    fontSize: 12,
    color: C.gray400,
  },
  kcalText: {
    fontSize: 14,
    fontWeight: "500",
    color: C.slate600,
  },
  searchEntryBar: {
    ...SURFACE_SHADOW_SUBTLE,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.surfaceBlueWash,
    backgroundColor: C.white,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchEntryText: {
    marginLeft: 8,
    flex: 1,
    fontSize: 16,
    color: C.gray400,
  },
  bookmarksSection: {
    marginBottom: 14,
  },
  bookmarksHeader: {
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  bookmarksTitle: {
    marginLeft: 6,
    fontSize: 15,
    fontWeight: "700",
    color: C.slate900,
  },
  bookmarksRow: {
    paddingRight: 4,
  },
  bookmarkItem: {
    ...SURFACE_SHADOW_SUBTLE,
    width: 150,
    marginRight: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.surfaceBlueWash,
    backgroundColor: C.white,
    overflow: "hidden",
  },
  bookmarkImage: {
    width: "100%",
    height: 80,
  },
  bookmarkImagePlaceholder: {
    width: "100%",
    height: 80,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.border,
  },
  bookmarkName: {
    minHeight: 48,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    fontWeight: "600",
    color: C.slate800,
  },
  emptyBox: {
    ...SURFACE_SHADOW,
    marginTop: 0,
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.surfaceBlueWash,
    backgroundColor: C.white,
    paddingHorizontal: 16,
    paddingVertical: 32,
  },
  safeArea: { flex: 1, backgroundColor: colors.white },
  /** Matches Home `content.paddingTop` + Meal Plan `topRow` inset */
  pageChrome: { flex: 1, paddingTop: 8 },
  brandHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    marginBottom: 20,
    backgroundColor: colors.white,
  },
  headerSideSpacer: { width: 40 },
  logoText: { fontSize: 14, fontWeight: "700", color: colors.textPrimary },
  screen: {
    flex: 1,
    backgroundColor: colors.white,
    paddingHorizontal: H_PADDING,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.textNavy,
  },
  primaryBtn: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: C.primary,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: "600",
    color: C.white,
  },
  loadingBox: {
    alignItems: "center",
    paddingVertical: 24,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 16,
    color: C.primary,
  },
});
