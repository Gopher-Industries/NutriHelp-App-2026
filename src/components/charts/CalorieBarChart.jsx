
import React from "react";
import { View, Text, useColorScheme } from "react-native";
import { CartesianChart, Bar, Line } from "victory-native";

import { colors } from "../../theme";

export default function CalorieBarChart({ data, goal }) {
  const isDark = useColorScheme() === "dark";
  const targetGoal = Number(goal) || 0;

  const chartData = data.map((d, i) => ({
    x: i.toString(),
    y: Number(d.intake) || 0,
    goalData: targetGoal,
    label: d.label,
  }));

  const hasData =
    chartData.some((d) => d.y > 0) || targetGoal > 0;

  const totalIntake = chartData.reduce(
    (sum, d) => sum + d.y,
    0
  );

  const overUnder =
    totalIntake - targetGoal * chartData.length;

  // FE-16: Explicit zero baseline prevents the smallest
  // positive calorie value from rendering as a zero-height bar.
  const maxY = Math.max(
    1,
    targetGoal,
    ...chartData.map((d) => d.y)
  );

  return (
    <View
      className={`rounded-2xl overflow-hidden ${
        isDark
          ? "border border-slate-700"
          : "border border-slate-200"
      }`}
      style={{
        backgroundColor: isDark
          ? colors.textSlate800
          : colors.white,
      }}
    >
      {/* Header */}

      <View className="px-5 pt-5 pb-2">
        <View className="flex-row items-center justify-between">
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text
              className={`text-lg font-bold ${
                isDark ? "text-white" : "text-slate-900"
              }`}
            >
              🔥 Calorie Intake vs Goal
            </Text>

            <Text
              className={`text-xs mt-1 ${
                isDark
                  ? "text-slate-400"
                  : "text-slate-500"
              }`}
            >
              {targetGoal > 0
                ? `Goal: ${targetGoal} kcal per meal`
                : "Track your daily meals"}
            </Text>
          </View>

          {hasData && targetGoal > 0 && (
            <View
              className="px-3 py-1.5 rounded-full"
              style={{
                backgroundColor:
                  overUnder <= 0
                    ? isDark
                      ? colors.c_052e16
                      : colors.surfaceGreenSoft
                    : isDark
                      ? colors.c_451a03
                      : colors.surfaceAmberSoft,
              }}
            >
              <Text
                className="text-xs font-bold"
                style={{
                  color:
                    overUnder <= 0
                      ? isDark
                        ? colors.successBright
                        : colors.successStrong
                      : colors.warning,
                }}
              >
                {overUnder <= 0
                  ? "✓ On Track"
                  : "⚠ Over"}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Calorie chart */}

      {hasData ? (
        <View className="px-2 pb-2">
          <View
            style={{ height: 200 }}
            accessible
            accessibilityLabel={
              `Calorie intake chart. ` +
              chartData
                .map(
                  (item) =>
                    `${item.label}: ${item.y} kilocalories`
                )
                .join(". ") +
              (targetGoal > 0
                ? `. Comparison goal: ${targetGoal} kilocalories per meal.`
                : ".")
            }
          >
            <CartesianChart
              data={chartData}
              xKey="x"
              yKeys={["y", "goalData"]}
              domain={{
                y: [0, maxY],
              }}
              domainPadding={{
                left: 40,
                right: 40,
                top: 40,
                bottom: 0,
              }}
            >
              {({ points, chartBounds }) => (
                <>
                  <Bar
                    chartBounds={chartBounds}
                    points={points.y}
                    color={
                      isDark
                        ? colors.successBright
                        : colors.successStrong
                    }
                    roundedCorners={{
                      topLeft: 6,
                      topRight: 6,
                    }}
                  />

                  {targetGoal > 0 &&
                    points.goalData && (
                      <Line
                        points={points.goalData}
                        color={
                          isDark
                            ? colors.c_fbbf24
                            : colors.warning
                        }
                        strokeWidth={2}
                      />
                    )}
                </>
              )}
            </CartesianChart>
          </View>

          {/* Meal labels */}

          <View className="flex-row justify-around px-3 pt-1 pb-3">
            {chartData.map((d) => (
              <View
                key={d.x}
                className="items-center"
                style={{ flex: 1 }}
              >
                <Text
                  className={`text-[11px] font-bold ${
                    isDark
                      ? "text-slate-400"
                      : "text-slate-500"
                  }`}
                  style={{ textAlign: "center" }}
                >
                  {d.label}
                </Text>

                <Text
                  className={`text-[10px] mt-0.5 ${
                    isDark
                      ? "text-slate-400"
                      : "text-slate-500"
                  }`}
                >
                  {d.y} kcal
                </Text>
              </View>
            ))}
          </View>

          {/* Chart legend */}

          <View className="flex-row justify-center px-5 pb-4 pt-1">
            <View className="flex-row items-center mr-5">
              <View
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 3,
                  backgroundColor: isDark
                    ? colors.successBright
                    : colors.successStrong,
                  marginRight: 6,
                }}
              />

              <Text
                className={`text-xs font-medium ${
                  isDark
                    ? "text-slate-400"
                    : "text-slate-500"
                }`}
              >
                Intake
              </Text>
            </View>

            {targetGoal > 0 && (
              <View className="flex-row items-center">
                <View
                  style={{
                    width: 12,
                    height: 3,
                    borderRadius: 2,
                    backgroundColor: isDark
                      ? colors.c_fbbf24
                      : colors.warning,
                    marginRight: 6,
                  }}
                />

                <Text
                  className={`text-xs font-medium ${
                    isDark
                      ? "text-slate-400"
                      : "text-slate-500"
                  }`}
                >
                  Goal ({targetGoal})
                </Text>
              </View>
            )}
          </View>
        </View>
      ) : (
        <View
          style={{
            height: 220,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text
            className={`text-sm ${
              isDark
                ? "text-slate-400"
                : "text-slate-500"
            }`}
          >
            Log your intake to see data here
          </Text>
        </View>
      )}
    </View>
  );
}
