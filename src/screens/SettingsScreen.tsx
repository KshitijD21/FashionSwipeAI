import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedButton } from "../components/ui/AnimatedButton";
import { GradientText } from "../components/ui/GradientText";
import { Theme } from "../theme";
import { SettingsScreenNavigationProp } from "../types/Navigation";

interface SettingsScreenProps {
  navigation: SettingsScreenNavigationProp;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  navigation,
}) => {
  const handleGoBack = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={[Theme.colors.primary, Theme.colors.secondary]}
        style={styles.container}
      >
        <View style={styles.content}>
          <GradientText style={styles.title}>Settings</GradientText>

          <Text style={styles.subtitle}>
            Configure your preferences and app settings
          </Text>

          <View style={styles.settingsSection}>
            <Text style={styles.sectionTitle}>Coming Soon</Text>
            <Text style={styles.description}>
              • Price range preferences{"\n"}• Category filters{"\n"}•
              Notification settings{"\n"}• Clear learning data{"\n"}• Account
              management
            </Text>
          </View>

          <AnimatedButton
            title="Back to Swiping"
            onPress={handleGoBack}
            variant="primary"
            size="lg"
            style={styles.backButton}
          />
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    flex: 1,
    padding: Theme.spacing.xl,
    justifyContent: "center",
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

  settingsSection: {
    backgroundColor: "rgba(26, 26, 26, 0.5)",
    padding: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.xl,
    marginBottom: Theme.spacing.xl,
    borderWidth: 1,
    borderColor: Theme.colors.glassBorder,
  },

  sectionTitle: {
    fontSize: Theme.typography.fontSizes.xl,
    fontWeight: Theme.typography.fontWeights.semibold,
    color: Theme.colors.accent,
    marginBottom: Theme.spacing.md,
  },

  description: {
    fontSize: Theme.typography.fontSizes.md,
    color: Theme.colors.textTertiary,
    lineHeight: Theme.typography.fontSizes.md * 1.6,
  },

  backButton: {
    marginTop: "auto",
  },
});

export default SettingsScreen;
