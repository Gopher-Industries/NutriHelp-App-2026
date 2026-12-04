
import { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import Card from "../../components/common/Card";
import useAppTheme from "../../hooks/useAppTheme";
import { useAccessibility } from "../../context/AccessibilityContext";

// FE-15: Static FAQ content based on existing application features.
// Content can be updated independently of the screen implementation.

const FAQ_ITEMS = [
  {
    id: "1",
    question: "What is NutriHelp?",
    answer:
      "NutriHelp is an application designed to support healthy eating and lifestyle habits through meal planning, nutrition tracking, recipes and health tools.",
  },
  {
    id: "2",
    question: "How do I log my meals?",
    answer:
      "Select Log Meal from the Home dashboard to access the Meals section and manage your daily meals.",
  },
  {
    id: "3",
    question: "How do I track my water intake?",
    answer:
      "Select Add Water from the Home dashboard to access the water intake screen and record your water consumption.",
  },
  {
    id: "4",
    question: "How do I find recipes?",
    answer:
      "Open the Recipes section to browse available recipes or search for a recipe that interests you.",
  },
  {
    id: "5",
    question: "How do I view my nutrition progress?",
    answer:
      "The Home dashboard displays your daily energy intake, hydration and completed meals. Select the relevant summary card to view more information.",
  },
  {
    id: "6",
    question: "How do I update my profile?",
    answer:
      "Open your Profile and select the edit profile option to update your personal information.",
  },
  {
    id: "7",
    question: "Can I change the text size?",
    answer:
      "NutriHelp provides accessibility settings with Normal, Large and Extra Large text size options to improve readability.",
  },
  {
    id: "8",
    question: "What is Elderly Mode?",
    answer:
      "Elderly Mode provides an alternative Home dashboard designed to improve accessibility and ease of use.",
  },
  {
    id: "9",
    question: "How do I reset my password?",
    answer:
      "Select Forgot Password on the login screen and follow the password recovery instructions.",
  },
  {
    id: "10",
    question: "How do I use the AI assistant?",
    answer:
      "Select Ask AI from the Home dashboard to open the NutriHelp chatbot.",
  },
];

export default function FAQScreen() {
  const { colors } = useAppTheme();
  const { fs, sh } = useAccessibility();

  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState([]);

  const filteredFAQs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      return FAQ_ITEMS;
    }

    return FAQ_ITEMS.filter((item) =>
      `${item.question} ${item.answer}`
        .toLowerCase()
        .includes(query)
    );
  }, [searchQuery]);

  const toggleQuestion = (id) => {
    setExpandedIds((previous) =>
      previous.includes(id)
        ? previous.filter((itemId) => itemId !== id)
        : [...previous, id]
    );
  };

  const clearSearch = () => {
    setSearchQuery("");
  };

  return (
    <SafeAreaView
      edges={["bottom"]}
      style={[
        styles.container,
        { backgroundColor: colors.background },
      ]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Introduction */}
        <View style={styles.introduction}>
          <View style={styles.helpIcon}>
            <Ionicons
              name="help-circle-outline"
              size={30}
              color="#245BA5"
            />
          </View>

          <Text
            accessibilityRole="header"
            style={[
              styles.heading,
              {
                color: colors.text,
                fontSize: fs(23),
              },
            ]}
          >
            Frequently Asked Questions
          </Text>

          <Text
            style={[
              styles.description,
              {
                color: colors.text,
                fontSize: fs(13),
              },
            ]}
          >
            Find answers to common questions about NutriHelp.
          </Text>
        </View>

        {/* Search */}
        <View
          style={[
            styles.searchContainer,
            {
              backgroundColor: colors.surface,
              minHeight: sh(52),
            },
          ]}
        >
          <Ionicons
            name="search-outline"
            size={21}
            color={colors.text}
            accessible={false}
          />

          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search questions..."
            placeholderTextColor={colors.text}
            accessibilityLabel="Search frequently asked questions"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={[
              styles.searchInput,
              {
                color: colors.text,
                fontSize: fs(14),
              },
            ]}
          />

          {searchQuery.length > 0 && (
            <Pressable
              onPress={clearSearch}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              style={styles.clearButton}
            >
              <Ionicons
                name="close-circle"
                size={22}
                color={colors.text}
              />
            </Pressable>
          )}
        </View>

        {/* Section heading */}
        <View style={styles.sectionHeader}>
          <Text
            accessibilityRole="header"
            style={[
              styles.sectionTitle,
              {
                color: colors.text,
                fontSize: fs(16),
              },
            ]}
          >
            {searchQuery.trim()
              ? "Search results"
              : "Common questions"}
          </Text>

          <Text
            accessibilityLiveRegion="polite"
            style={[
              styles.resultCount,
              {
                color: colors.text,
                fontSize: fs(11),
              },
            ]}
          >
            {filteredFAQs.length}{" "}
            {filteredFAQs.length === 1
              ? "question"
              : "questions"}
          </Text>
        </View>

        {/* FAQ accordion */}
        {filteredFAQs.map((item) => {
          const isExpanded = expandedIds.includes(item.id);

          return (
            <Card key={item.id} style={styles.faqCard}>
              <Pressable
                onPress={() => toggleQuestion(item.id)}
                accessibilityRole="button"
                accessibilityLabel={item.question}
                accessibilityHint={
                  isExpanded
                    ? "Collapses the answer"
                    : "Expands the answer"
                }
                accessibilityState={{ expanded: isExpanded }}
                android_ripple={{ color: "#80808020" }}
                style={[
                  styles.questionRow,
                  { minHeight: sh(60) },
                ]}
              >
                <Text
                  style={[
                    styles.question,
                    {
                      color: colors.text,
                      fontSize: fs(14),
                    },
                  ]}
                >
                  {item.question}
                </Text>

                <Ionicons
                  name={
                    isExpanded
                      ? "chevron-up"
                      : "chevron-down"
                  }
                  size={20}
                  color={colors.text}
                  accessible={false}
                />
              </Pressable>

              {isExpanded && (
                <View style={styles.answerContainer}>
                  <Text
                    style={[
                      styles.answer,
                      {
                        color: colors.text,
                        fontSize: fs(13),
                        lineHeight: fs(21),
                      },
                    ]}
                  >
                    {item.answer}
                  </Text>
                </View>
              )}
            </Card>
          );
        })}

        {/* Empty search state */}
        {filteredFAQs.length === 0 && (
          <Card style={styles.emptyCard}>
            <Ionicons
              name="search-outline"
              size={44}
              color={colors.text}
            />

            <Text
              style={[
                styles.emptyTitle,
                {
                  color: colors.text,
                  fontSize: fs(16),
                },
              ]}
            >
              No questions found
            </Text>

            <Text
              style={[
                styles.emptyDescription,
                {
                  color: colors.text,
                  fontSize: fs(13),
                },
              ]}
            >
              Try searching with a different keyword.
            </Text>

            <Pressable
              onPress={clearSearch}
              accessibilityRole="button"
              accessibilityLabel="Show all questions"
              style={styles.resetButton}
            >
              <Text
                style={[
                  styles.resetButtonText,
                  { fontSize: fs(13) },
                ]}
              >
                Show all questions
              </Text>
            </Pressable>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 32,
  },

  introduction: {
    marginBottom: 24,
  },

  helpIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "#E8F0FC",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },

  heading: {
    fontWeight: "700",
    marginBottom: 8,
  },

  description: {
    fontWeight: "400",
    lineHeight: undefined,
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#94A3B8",
    paddingHorizontal: 14,
    marginBottom: 24,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    marginLeft: 10,
    paddingVertical: 12,
  },

  clearButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  sectionHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    gap: 8,
  },

  sectionTitle: {
    fontWeight: "700",
  },

  resultCount: {
    fontWeight: "400",
  },

  faqCard: {
    padding: 0,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    marginBottom: 12,
  },

  questionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
  },

  question: {
    flex: 1,
    minWidth: 0,
    marginRight: 14,
    fontWeight: "600",
  },

  answerContainer: {
    borderTopWidth: 1,
    borderTopColor: "#CBD5E1",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 18,
  },

  answer: {
    fontWeight: "400",
  },

  emptyCard: {
    alignItems: "center",
    paddingVertical: 32,
    borderRadius: 16,
  },

  emptyTitle: {
    fontWeight: "700",
    marginTop: 16,
    textAlign: "center",
  },

  emptyDescription: {
    marginTop: 8,
    textAlign: "center",
  },

  resetButton: {
    backgroundColor: "#245BA5",
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    justifyContent: "center",
    marginTop: 20,
  },

  resetButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    textAlign: "center",
  },
});
