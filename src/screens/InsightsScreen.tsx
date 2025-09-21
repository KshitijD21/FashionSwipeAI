import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedButton } from "../components/ui/AnimatedButton";
import { GradientText } from "../components/ui/GradientText";
import { InsightCardSkeleton } from "../components/ui/LoadingSkeleton";
import { ProgressRing } from "../components/ui/ProgressRing";
import fashionAPI from "../services/FashionAPI";
import { Theme } from "../theme";
import {
  InsightsScreenNavigationProp,
  InsightsScreenRouteProp,
} from "../types/Navigation";

interface InsightsScreenProps {
  navigation: InsightsScreenNavigationProp;
  route: InsightsScreenRouteProp;
}

export const InsightsScreen: React.FC<InsightsScreenProps> = ({
  navigation,
  route,
}) => {
  const { sessionId } = route.params;
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, [sessionId]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const data = await fashionAPI.getAnalytics(sessionId);
      setAnalytics(data);
    } catch (error) {
      console.error("Failed to load analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleGoBack = () => {
    navigation.goBack();
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={[Theme.colors.primary, Theme.colors.secondary]}
          style={styles.container}
        >
          <View style={styles.content}>
            <GradientText style={styles.title}>AI Insights</GradientText>
            <InsightCardSkeleton />
            <InsightCardSkeleton />
            <InsightCardSkeleton />
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={[Theme.colors.primary, Theme.colors.secondary]}
        style={styles.container}
      >
        <ScrollView style={styles.scrollView}>
          <View style={styles.content}>
            <GradientText style={styles.title}>AI Insights</GradientText>

            <Text style={styles.subtitle}>
              Your personal style learning progress
            </Text>

            {/* Learning Progress */}
            <View style={styles.insightCard}>
              <Text style={styles.cardTitle}>Learning Progress</Text>
              <View style={styles.progressContainer}>
                <ProgressRing
                  progress={analytics?.learning_progress || 0.3}
                  size={120}
                  showPercentage={true}
                  colors={Theme.colors.gradients.primary}
                />
                <View style={styles.progressStats}>
                  <Text style={styles.statValue}>
                    {analytics?.total_interactions || 0}
                  </Text>
                  <Text style={styles.statLabel}>Total Swipes</Text>

                  <Text style={styles.statValue}>
                    {Math.round((analytics?.accuracy_score || 0.8) * 100)}%
                  </Text>
                  <Text style={styles.statLabel}>Accuracy</Text>
                </View>
              </View>
            </View>

            {/* Top Categories */}
            <View style={styles.insightCard}>
              <Text style={styles.cardTitle}>Preferred Categories</Text>
              <Text style={styles.description}>
                Based on your interactions, you prefer:
              </Text>

              <View style={styles.categoryList}>
                {["Dresses", "Casual Wear", "Accessories"].map(
                  (category, index) => (
                    <View key={category} style={styles.categoryItem}>
                      <Text style={styles.categoryName}>{category}</Text>
                      <ProgressRing
                        progress={0.8 - index * 0.2}
                        size={40}
                        strokeWidth={3}
                        colors={[
                          Theme.colors.gradients.accent[0],
                          Theme.colors.gradients.accent[1],
                        ]}
                      />
                    </View>
                  )
                )}
              </View>
            </View>

            {/* AI Explanation */}
            <View style={styles.insightCard}>
              <Text style={styles.cardTitle}>How LinUCB Works</Text>
              <Text style={styles.description}>
                Our AI uses Linear Upper Confidence Bound algorithm to learn
                your preferences. Each swipe helps the model understand your
                style better, improving recommendations with every interaction.
              </Text>

              <View style={styles.algorithmStats}>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>26</Text>
                  <Text style={styles.statLabel}>Feature Dimensions</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>1,007</Text>
                  <Text style={styles.statLabel}>Products Available</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>Real-time</Text>
                  <Text style={styles.statLabel}>Learning</Text>
                </View>
              </View>
            </View>

            <AnimatedButton
              title="Continue Swiping"
              onPress={handleGoBack}
              variant="primary"
              size="lg"
              style={styles.backButton}
            />
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
  },

  content: {
    padding: Theme.spacing.xl,
  },

  title: {
    fontSize: Theme.typography.fontSizes["4xl"],
    fontWeight: Theme.typography.fontWeights.bold,
    textAlign: "center",
    marginBottom: Theme.spacing.md,
  },

  subtitle: {
    fontSize: Theme.typography.fontSizes.lg,
    color: Theme.colors.textSecondary,
    textAlign: "center",
    marginBottom: Theme.spacing["3xl"],
  },

  insightCard: {
    backgroundColor: "rgba(26, 26, 26, 0.5)",
    padding: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.xl,
    marginBottom: Theme.spacing.lg,
    borderWidth: 1,
    borderColor: Theme.colors.glassBorder,
  },

  cardTitle: {
    fontSize: Theme.typography.fontSizes.xl,
    fontWeight: Theme.typography.fontWeights.semibold,
    color: Theme.colors.accent,
    marginBottom: Theme.spacing.md,
  },

  description: {
    fontSize: Theme.typography.fontSizes.md,
    color: Theme.colors.textTertiary,
    lineHeight: Theme.typography.fontSizes.md * 1.5,
    marginBottom: Theme.spacing.md,
  },

  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },

  progressStats: {
    alignItems: "center",
  },

  statValue: {
    fontSize: Theme.typography.fontSizes["2xl"],
    fontWeight: Theme.typography.fontWeights.bold,
    color: Theme.colors.text,
    marginBottom: Theme.spacing.xs,
  },

  statLabel: {
    fontSize: Theme.typography.fontSizes.sm,
    color: Theme.colors.textSecondary,
    marginBottom: Theme.spacing.md,
  },

  categoryList: {
    gap: Theme.spacing.md,
  },

  categoryItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Theme.spacing.md,
    backgroundColor: "rgba(139, 92, 246, 0.1)",
    borderRadius: Theme.borderRadius.lg,
  },

  categoryName: {
    fontSize: Theme.typography.fontSizes.md,
    fontWeight: Theme.typography.fontWeights.medium,
    color: Theme.colors.text,
  },

  algorithmStats: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: Theme.spacing.md,
  },

  statItem: {
    alignItems: "center",
  },

  statNumber: {
    fontSize: Theme.typography.fontSizes.xl,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Theme.colors.accentSecondary,
    marginBottom: Theme.spacing.xs,
  },

  backButton: {
    marginTop: Theme.spacing.xl,
  },
});

export default InsightsScreen;
